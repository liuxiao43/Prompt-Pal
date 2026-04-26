// integrations/ai/dynamicQuestionGenerator.js — generate clarifying questions
// for an upgrade flow using the user's chosen AI provider.
//
// Returns a STRICT shape:
//   { category: string, questions: [
//       { id, title, type: 'single'|'multi'|'text', options:[{label,value}], skipAllowed }
//     ] }
//
// Falls back to questions.js (QUESTION_SETS / STUDENT_MODES) if anything fails.

const DynamicQuestionGenerator = {
  /**
   * @param {object} ctx
   *   roughPrompt, category, mode, modeId, academicContext, attachedFiles,
   *   targetAgent
   * @param {object} provider { providerId, key } from AIProviderClient.resolveProvider
   * @returns {Promise<{questions: Array, category: string, source: 'ai'|'fallback'}>}
   */
  async generate(ctx, provider) {
    const fallback = () => ({
      questions: this._fallbackQuestions(ctx),
      category: ctx.category || "general",
      source: "fallback",
    });

    const isLovable = provider && provider.providerId === "lovable";
    if (!provider || !provider.providerId || (!isLovable && !provider.key)) return fallback();

    const sys = this._systemPrompt();
    const user = this._userPrompt(ctx);
    try {
      let raw = await this._ask(provider, sys, user);
      let parsed = this._safeParse(raw);
      if (!parsed) {
        // One repair pass: stricter instruction.
        const repair = await this._ask(
          provider,
          sys + "\n\nReturn ONLY valid JSON. No prose, no code fences.",
          user + "\n\nYour previous reply was not valid JSON. Return ONLY the JSON object."
        );
        parsed = this._safeParse(repair);
      }
      const validated = this._validate(parsed);
      if (!validated) return fallback();
      return { ...validated, source: "ai" };
    } catch {
      return fallback();
    }
  },

  /* ---------- Provider call ---------- */
  async _ask(provider, sys, user) {
    const messages = [
      { role: "system", content: sys },
      { role: "user", content: user },
    ];
    const r = provider.providerId === "lovable"
      ? await LovableAiClient.chat({ messages, temperature: 0.5, maxTokens: 900, purpose: "questions" })
      : await AIProviderClient.chat({
          providerId: provider.providerId,
          key: provider.key,
          messages,
          temperature: 0.5,
          maxTokens: 900,
        });
    if (!r.ok) throw new Error(r.error || "ai-error");
    return r.text || "";
  },

  /* ---------- Prompts ---------- */
  _systemPrompt() {
    return [
      "You generate 3 to 6 highly specific clarifying questions that help an AI assistant build a stronger final prompt for a student.",
      "Avoid generic questions like 'What tone do you want?'. Anchor every question to the user's actual prompt and context.",
      "Each question must include 2-4 specific answer options that reference the user's topic, OR be type 'text' for short free-text.",
      "Output STRICT JSON only with this shape:",
      '{ "category": "string", "questions": [ { "id": "snake_case", "title": "string", "type": "single|multi|text", "options": [ { "label": "string", "value": "string" } ], "skipAllowed": true } ] }',
      "For type=text, options can be an empty array.",
      "Do NOT wrap in markdown or code fences.",
    ].join("\n");
  },

  _userPrompt(ctx) {
    const lines = [];
    lines.push(`Rough prompt: """${(ctx.roughPrompt || "").trim()}"""`);
    if (ctx.category)   lines.push(`Detected category: ${ctx.category}`);
    if (ctx.mode === "student" && ctx.modeId) lines.push(`Student mode: ${ctx.modeId}`);
    if (ctx.targetAgent) lines.push(`Target AI agent: ${ctx.targetAgent}`);
    if (ctx.academicContext) {
      const a = ctx.academicContext;
      lines.push("Academic context:");
      if (a.courseName) lines.push(`  Course: ${a.courseName}${a.courseCode ? " (" + a.courseCode + ")" : ""}`);
      if (a.title)      lines.push(`  Assignment: ${a.title}`);
      if (a.dueDate || a.dueDateText) lines.push(`  Due: ${a.dueDate || a.dueDateText}`);
      if (a.instructions) lines.push(`  Instructions: ${String(a.instructions).slice(0, 600)}`);
      if (a.rubric)       lines.push(`  Rubric: ${String(a.rubric).slice(0, 400)}`);
    }
    if (ctx.attachedFiles && ctx.attachedFiles.length) {
      lines.push("Attached files:");
      for (const f of ctx.attachedFiles) {
        const tag = f.kind === "image" ? "[image]" : (f.ok ? "[text]" : "[binary]");
        lines.push(`  ${tag} ${f.name}${f.text ? " — sample: " + String(f.text).slice(0, 160).replace(/\s+/g, " ") : ""}`);
      }
    }
    lines.push("");
    lines.push("Return ONLY the JSON object — no commentary.");
    return lines.join("\n");
  },

  /* ---------- JSON parse + validate ---------- */
  _safeParse(raw) {
    if (!raw) return null;
    let s = String(raw).trim();
    // Strip code fences if any.
    s = s.replace(/^```(?:json)?\s*/i, "").replace(/```$/g, "").trim();
    // Some providers wrap with prose; grab the first {...} block.
    const first = s.indexOf("{");
    const last  = s.lastIndexOf("}");
    if (first === -1 || last === -1 || last <= first) return null;
    const slice = s.slice(first, last + 1);
    try { return JSON.parse(slice); } catch { return null; }
  },

  _validate(obj) {
    if (!obj || typeof obj !== "object") return null;
    const questions = Array.isArray(obj.questions) ? obj.questions : null;
    if (!questions || questions.length === 0) return null;
    const cleaned = [];
    for (const q of questions) {
      if (!q || typeof q !== "object") continue;
      const id = String(q.id || "").trim() || ("q_" + cleaned.length);
      const title = String(q.title || "").trim();
      if (!title) continue;
      let type = String(q.type || "single").toLowerCase();
      if (!["single", "multi", "text"].includes(type)) type = "single";
      let options = Array.isArray(q.options) ? q.options : [];
      options = options
        .map((o) => ({
          label: String((o && o.label) || (o && o.value) || "").trim(),
          value: String((o && o.value) || (o && o.label) || "").trim(),
        }))
        .filter((o) => o.label && o.value)
        .slice(0, 6);
      if (type !== "text" && options.length === 0) continue;
      const skipAllowed = q.skipAllowed === false ? false : true;
      cleaned.push({ id, title, type, options, skipAllowed });
      if (cleaned.length >= 6) break;
    }
    if (cleaned.length === 0) return null;
    return {
      category: typeof obj.category === "string" ? obj.category : "general",
      questions: cleaned,
    };
  },

  /* ---------- Fallback ---------- */
  _fallbackQuestions(ctx) {
    // Reuse static sets from questions.js when available.
    if (ctx.mode === "student" && ctx.modeId &&
        typeof STUDENT_MODES !== "undefined" && STUDENT_MODES[ctx.modeId]) {
      return STUDENT_MODES[ctx.modeId].questions.map(this._normalizeStatic);
    }
    if (typeof QUESTION_SETS !== "undefined") {
      const set = QUESTION_SETS[ctx.category] || QUESTION_SETS.general;
      if (set) return set.map(this._normalizeStatic);
    }
    return [];
  },

  _normalizeStatic(q) {
    return {
      id: q.id,
      title: q.title,
      type: "single",
      options: (q.options || []).map((o) => ({ label: o.label, value: o.value })),
      skipAllowed: true,
    };
  },
};

if (typeof window !== "undefined") window.DynamicQuestionGenerator = DynamicQuestionGenerator;
