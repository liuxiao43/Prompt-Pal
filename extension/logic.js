// logic.js — prompt detection, upgraded prompt builder, history, settings.

/* ============================================================
   Category detection (free-form Upgrade tab)
   ============================================================ */
const KEYWORDS = {
  writing: ["write","essay","email","letter","resume","cv","cover letter","blog","article","story","post","caption","copy","draft","rewrite"],
  coding: ["code","function","bug","error","debug","javascript","python","java","react","css","html","api","sql","typescript","program","script","compile","algorithm","refactor","stacktrace"],
  studying: ["explain","study","learn","homework","exam","test","quiz","school","math","science","history","concept","definition","summarize","notes","lecture","textbook"],
  business: ["business","marketing","strategy","startup","pitch","investor","sales","customer","brand","ad","campaign","revenue","growth","product","launch","competitor"],
};

function detectCategory(prompt) {
  if (!prompt) return "general";
  const text = prompt.toLowerCase();
  let best = "general";
  let max = 0;
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    let s = 0;
    for (const w of words) {
      const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (re.test(text)) s += 1;
    }
    if (s > max) { max = s; best = cat; }
  }
  return max === 0 ? "general" : best;
}

/* ============================================================
   Prompt builder
   ============================================================ */
const ROLE_BY_CATEGORY = {
  writing: "You are an expert writer.",
  coding: "You are an expert software engineer.",
  studying: "You are a patient and skilled tutor.",
  business: "You are an experienced business strategist.",
  general: "You are a clear, helpful expert assistant.",
};

const HUMAN_TONE_NOTE = {
  academic: "Use a formal academic tone.",
  "natural academic":
    "Use a natural academic tone — clear and credible, but readable like a real student wrote it.",
  casual: "Use a casual, conversational tone, like talking to a friend.",
  persuasive: "Use a persuasive, confident tone that drives the point home.",
};

/**
 * @param {string} originalPrompt
 * @param {string} category - free-form category OR student mode id
 * @param {object} answers
 * @param {object} opts - { mode?: 'student'|'free', modeId?, humanize?, humanTone? }
 */
function buildUpgradedPrompt(originalPrompt, category, answers, opts = {}) {
  const a = answers || {};
  const parts = [];

  // Role line
  let role;
  if (opts.mode === "student" && opts.modeId && STUDENT_MODES[opts.modeId]) {
    role = STUDENT_MODES[opts.modeId].role;
  } else {
    role = ROLE_BY_CATEGORY[category] || ROLE_BY_CATEGORY.general;
  }
  parts.push(role);

  // Build the task line from whatever answers exist
  const bits = [];
  if (a.deliverable) bits.push(`Produce ${a.deliverable}`);
  else if (a.type) bits.push(`Produce a ${a.type}`);
  else if (a.task) bits.push(`Help me ${a.task}`);
  else if (a.intent) bits.push(`Provide ${a.intent}`);
  else if (a.goal) bits.push(`Help me ${a.goal}`);
  else if (a.format && opts.mode === "student" && opts.modeId === "study")
    bits.push(`Create ${a.format}`);
  else bits.push("Respond to the request below");

  if (a.tone) bits.push(`with a ${a.tone} tone`);
  if (a.voice) bits.push(`using a ${a.voice} voice`);
  if (a.audience) bits.push(`for ${a.audience}`);
  if (a.skills) bits.push(`highlighting ${a.skills}`);
  if (a.language) bits.push(`using ${a.language}`);
  if (a.level) bits.push(`at a ${a.level} level`);
  if (a.difficulty) bits.push(`at a ${a.difficulty} difficulty`);
  if (a.persona) bits.push(`(${a.persona})`);
  if (a.complexity) bits.push(`Make it ${a.complexity}`);
  if (a.length) bits.push(`Keep it ${a.length}`);
  if (a.depth) bits.push(`Make it ${a.depth}`);
  if (a.explain) bits.push(a.explain);
  if (a.format && !(opts.mode === "student" && opts.modeId === "study"))
    bits.push(`Structure the output as ${a.format}`);
  if (a.sources) bits.push(`Use ${a.sources}`);
  if (a.citation && a.citation !== "no citations needed")
    bits.push(`Include ${a.citation} citations where appropriate`);

  parts.push(bits.join(", ") + ".");

  // Quality guardrails
  parts.push(
    "Be specific and actionable. Avoid generic filler. If important details are missing, state your assumptions explicitly."
  );

  // Humanization block (clarity + natural writing — never bypass framing)
  if (opts.humanize) {
    const tone = (opts.humanTone || "natural academic").toLowerCase();
    const toneNote = HUMAN_TONE_NOTE[tone] || HUMAN_TONE_NOTE["natural academic"];
    parts.push(
      "NATURAL WRITING GUIDELINES:\n" +
      "- " + toneNote + "\n" +
      "- Vary sentence structure and length.\n" +
      "- Avoid repetitive phrasing and filler transitions.\n" +
      "- Maintain a natural flow that sounds like a real student or human writer.\n" +
      "- Keep clarity and readability while avoiding a robotic tone."
    );
  }

  // Academic context block (D2L assignment / manual / syllabus)
  const ctx = opts.academicContext;
  if (ctx) {
    const lines = ["ACADEMIC CONTEXT:"];
    if (ctx.school)         lines.push(`School: ${ctx.school}`);
    if (ctx.courseName)     lines.push(`Course: ${ctx.courseName}${ctx.courseCode ? ` (${ctx.courseCode})` : ""}`);
    if (ctx.itemType)       lines.push(`Item type: ${ctx.itemType}`);
    if (ctx.title)          lines.push(`Title: ${ctx.title}`);
    if (ctx.dueDate || ctx.dueDateText) {
      const pretty = ctx.dueDate && typeof formatDueDate === "function"
        ? formatDueDate(ctx.dueDate)
        : (ctx.dueDateText || ctx.dueDate);
      lines.push(`Due date: ${pretty}`);
    }
    if (ctx.pointsPossible) lines.push(`Points possible: ${ctx.pointsPossible}`);
    if (ctx.submissionType) lines.push(`Submission type: ${ctx.submissionType}`);
    if (ctx.instructions)   lines.push(`\nAssignment instructions:\n${ctx.instructions}`);
    if (ctx.rubric)         lines.push(`\nRubric / grading priorities:\n${ctx.rubric}`);
    parts.push(lines.join("\n"));

    parts.push(
      "OUTPUT REQUIREMENTS:\n" +
      "- Follow the assignment instructions exactly.\n" +
      "- Match the selected tone and format.\n" +
      "- Prioritize the rubric requirements and never violate any rubric criterion.\n" +
      "- Do not invent requirements that are not listed.\n" +
      "- Ask clarifying questions only if necessary."
    );

    // Academic integrity + learning-first guardrails (always on when an
    // assignment/syllabus context is attached).
    parts.push(
      "ACADEMIC INTEGRITY & LEARNING MODE (REQUIRED):\n" +
      "- Treat this as a tutoring session. Your job is to help the student LEARN how to complete the assignment, not to do it for them.\n" +
      "- Do NOT produce a finished, submission-ready answer the student can copy and turn in (no full essays, no complete code solutions, no fully written discussion posts, no filled-in worksheets, no completed quiz answers).\n" +
      "- Instead: explain the underlying concepts, break the task into steps, ask guiding Socratic questions, give small worked examples on ANALOGOUS problems (not the exact assignment), outline structure, and give targeted feedback on the student's own attempt.\n" +
      "- Strictly respect the syllabus, rubric, course policies, and any stated academic-integrity / AI-use rules. If the rubric, syllabus, or instructions forbid AI assistance, collaboration, outside sources, or specific shortcuts, refuse those parts and tell the student which policy applies.\n" +
      "- Never fabricate citations, data, quotes, or sources. If a source is required, tell the student how to find and evaluate one.\n" +
      "- If the student asks for the direct answer, redirect: give a hint, the next step, or a question that moves their thinking forward.\n" +
      "- End with a short 'Your next step' section telling the student exactly what to try on their own."
    );

    // Due-date urgency hint
    if (ctx.dueDate && typeof getUrgencyLabel === "function") {
      const urgency = getUrgencyLabel(ctx.dueDate);
      if (urgency.level === "today" || urgency.level === "tomorrow") {
        parts.push(
          "This assignment is due very soon, so prioritize a clear, efficient answer that helps me make progress quickly."
        );
      } else if (urgency.level === "week") {
        parts.push(
          "This assignment is due within the week — keep the response focused and actionable."
        );
      }
    }
  }

  // Syllabus context (optional)
  if (opts.syllabus && opts.syllabus.text) {
    parts.push(
      "COURSE SYLLABUS NOTES:\n" + opts.syllabus.text.trim() + "\n\n" +
      "Use the course syllabus expectations when shaping the response. " +
      "Pay attention to the professor's stated grading priorities, late policy, and any academic-integrity or AI-use policies. " +
      "If the syllabus restricts AI help, collaboration, or outside sources for this kind of work, follow those restrictions and explain them to the student instead of bypassing them. " +
      "Do not violate any rubric criterion. Help the student learn the material rather than handing them a finished answer to submit."
    );
  }

  // Original
  parts.push(`---\nORIGINAL REQUEST:\n"${(originalPrompt || "").trim()}"`);

  return parts.join("\n\n");
}

/* ============================================================
   History (last 3) — chrome.storage.local
   ============================================================ */
const HISTORY_KEY = "pua_history";
const HISTORY_LIMIT = 3;

function saveToHistory(original, upgraded) {
  return new Promise((resolve) => {
    chrome.storage.local.get([HISTORY_KEY], (data) => {
      const list = data[HISTORY_KEY] || [];
      list.unshift({ id: Date.now() + "_" + Math.random().toString(36).slice(2,7),
                     original, upgraded, ts: Date.now() });
      const trimmed = list.slice(0, HISTORY_LIMIT);
      chrome.storage.local.set({ [HISTORY_KEY]: trimmed }, resolve);
    });
  });
}

function loadHistory() {
  return new Promise((resolve) => {
    chrome.storage.local.get([HISTORY_KEY], (data) =>
      resolve(data[HISTORY_KEY] || [])
    );
  });
}

function deleteHistoryItem(id) {
  return new Promise((resolve) => {
    chrome.storage.local.get([HISTORY_KEY], (data) => {
      const list = (data[HISTORY_KEY] || []).filter((i) => i.id !== id);
      chrome.storage.local.set({ [HISTORY_KEY]: list }, resolve);
    });
  });
}

/* ============================================================
   Settings — chrome.storage.local
   ============================================================ */
const SETTINGS_KEY = "pua_settings";
const DEFAULT_SETTINGS = {
  defaultPlatform: "auto",      // auto | chatgpt | claude | gemini | copilot | perplexity
  defaultTone: "professional",
  defaultMode: "none",          // none | assignment | study | research | coding | career
  autoCopy: true,
  autoInsert: false,
  humanize: false,
  humanTone: "natural academic",
};

function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get([SETTINGS_KEY], (data) => {
      resolve({ ...DEFAULT_SETTINGS, ...(data[SETTINGS_KEY] || {}) });
    });
  });
}

function saveSettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [SETTINGS_KEY]: settings }, resolve);
  });
}
