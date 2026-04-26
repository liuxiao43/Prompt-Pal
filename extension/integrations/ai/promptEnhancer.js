// integrations/ai/promptEnhancer.js — final-prompt enhancement via the
// user's selected provider. Falls back to the local buildUpgradedPrompt
// when no provider is available or the call fails.

const PromptEnhancer = {
  /**
   * @param {object} input
   *   roughPrompt, category, mode, modeId, answers, academicContext,
   *   attachedFiles, targetAgent, humanize, humanTone
   * @param {object|null} provider { providerId, key } or null
   * @returns {Promise<{ text: string, source: 'ai'|'local', providerId?: string, error?: string }>}
   */
  async enhance(input, provider) {
    const localText = buildUpgradedPrompt(
      input.roughPrompt,
      input.category,
      input.answers || {},
      {
        mode: input.mode,
        modeId: input.modeId,
        humanize: !!input.humanize,
        humanTone: input.humanTone,
        academicContext: input.academicContext || null,
      }
    );

    // Append extracted-file block if present so the AI sees what's attached.
    let localFull = localText;
    if (input.attachedFiles && input.attachedFiles.length &&
        typeof FileExtract !== "undefined" && FileExtract.buildAttachmentBlock) {
      const block = FileExtract.buildAttachmentBlock(input.attachedFiles);
      if (block) localFull += "\n\n" + block;
    }

    // Lovable AI is allowed without a key. BYO providers require a key.
    const isLovable = provider && provider.providerId === "lovable";
    if (!provider || !provider.providerId || (!isLovable && !provider.key)) {
      return { text: localFull, source: "local" };
    }

    try {
      const sys = this._systemPrompt();
      const user = this._userPrompt(input, localFull);
      const messages = [
        { role: "system", content: sys },
        { role: "user", content: user },
      ];
      const r = isLovable
        ? await LovableAiClient.chat({ messages, temperature: 0.4, maxTokens: 1400, purpose: "enhance" })
        : await AIProviderClient.chat({
            providerId: provider.providerId,
            key: provider.key,
            messages,
            temperature: 0.4,
            maxTokens: 1400,
          });
      if (!r.ok || !r.text || !r.text.trim()) {
        return { text: localFull, source: "local", error: r && r.error };
      }
      return {
        text: this._stripFences(r.text).trim(),
        source: "ai",
        providerId: provider.providerId,
      };
    } catch (err) {
      return { text: localFull, source: "local", error: err && err.message };
    }
  },

  _systemPrompt() {
    return [
      "You are a senior prompt engineer. Rewrite the user's rough request into a single, polished, ready-to-paste prompt for another AI assistant.",
      "Output requirements:",
      "- Return ONLY the final prompt text. No commentary, no preamble, no markdown fences.",
      "- Be specific and actionable. Avoid generic filler.",
      "- Include: task role, context, constraints, output format, attachment references.",
      "- If attachments exist, tell the target AI how to use them.",
      "- State any necessary assumptions briefly.",
      "- Preserve the user's intent. Do not invent assignment requirements.",
    ].join("\n");
  },

  _userPrompt(input, localDraft) {
    const lines = [];
    lines.push(`Rough prompt: """${(input.roughPrompt || "").trim()}"""`);
    if (input.category) lines.push(`Category: ${input.category}`);
    if (input.mode === "student" && input.modeId) lines.push(`Student mode: ${input.modeId}`);
    if (input.targetAgent) lines.push(`Target AI agent: ${input.targetAgent}`);
    if (input.humanize)  lines.push(`Tone: ${input.humanTone || "natural academic"} (humanized)`);

    const a = input.answers || {};
    const ansEntries = Object.entries(a).filter(([, v]) => v != null && String(v).trim() !== "");
    if (ansEntries.length) {
      lines.push("User clarifications:");
      for (const [k, v] of ansEntries) {
        lines.push(`  ${k}: ${Array.isArray(v) ? v.join(", ") : v}`);
      }
    }

    if (input.academicContext) {
      const c = input.academicContext;
      lines.push("Academic context:");
      if (c.courseName)  lines.push(`  Course: ${c.courseName}${c.courseCode ? " (" + c.courseCode + ")" : ""}`);
      if (c.title)       lines.push(`  Assignment: ${c.title}`);
      if (c.dueDate || c.dueDateText) lines.push(`  Due: ${c.dueDate || c.dueDateText}`);
      if (c.pointsPossible) lines.push(`  Points: ${c.pointsPossible}`);
      if (c.submissionType) lines.push(`  Submission: ${c.submissionType}`);
      if (c.instructions) lines.push(`  Instructions: ${String(c.instructions).slice(0, 1200)}`);
      if (c.rubric)       lines.push(`  Rubric: ${String(c.rubric).slice(0, 600)}`);
    }

    if (input.attachedFiles && input.attachedFiles.length) {
      lines.push("Attachments:");
      for (const f of input.attachedFiles) {
        const tag = f.kind === "image" ? "[image]" : (f.ok ? "[text-extracted]" : "[binary]");
        lines.push(`  ${tag} ${f.name} (${f.size || 0} bytes)`);
        if (f.ok && f.text) {
          lines.push(`    Preview: ${String(f.text).slice(0, 400).replace(/\s+/g, " ")}`);
        }
      }
      lines.push("Reference these attachments in the final prompt and tell the target AI to use them.");
    }

    lines.push("");
    lines.push("Local draft (use as a starting point, improve it):");
    lines.push(localDraft);
    lines.push("");
    lines.push("Return ONLY the improved final prompt.");
    return lines.join("\n");
  },

  _stripFences(s) {
    return String(s || "")
      .replace(/^```(?:[a-z]+)?\s*/i, "")
      .replace(/```$/g, "");
  },
};

if (typeof window !== "undefined") window.PromptEnhancer = PromptEnhancer;
