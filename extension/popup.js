// popup.js — orchestrates tabs, flow, settings, history, multi-AI injection,
// and the Academic Hub (D2L imports + manual + syllabus).

/* ============================================================
   Element refs
   ============================================================ */
const $ = (id) => document.getElementById(id);
const els = {
  tabs: document.querySelectorAll(".tab"),
  panels: document.querySelectorAll(".tab-panel"),

  platformBadge: $("platformBadge"),

  // upgrade flow
  promptInput: $("promptInput"),
  inputError: $("inputError"),
  startBtn: $("startBtn"),
  templates: document.querySelectorAll(".chip"),
  humanizeToggle: $("humanizeToggle"),
  humanToneWrap: $("humanToneWrap"),
  humanToneSelect: $("humanToneSelect"),

  // context attach
  ctxAttachWrap: $("ctxAttachWrap"),
  useContextToggle: $("useContextToggle"),
  contextSelect: $("contextSelect"),
  ctxAttachHelp: $("ctxAttachHelp"),
  ctxPreview: $("ctxPreview"),

  // file attachments
  fileInput: $("fileInput"),
  fileList: $("fileList"),
  fileAttachError: $("fileAttachError"),
  screenshotBtn: $("screenshotBtn"),
  progressBar: $("progressBar"),
  categoryLabel: $("categoryLabel"),
  questionTitle: $("questionTitle"),
  optionsContainer: $("optionsContainer"),
  backBtn: $("backBtn"),
  skipBtn: $("skipBtn"),
  stepCounter: $("stepCounter"),

  steps: {
    input: $("step-input"),
    questions: $("step-questions"),
    result: $("step-result"),
  },

  resultBox: $("resultBox"),
  copyBtn: $("copyBtn"),
  injectBtn: $("injectBtn"),
  regenBtn: $("regenBtn"),
  restartBtn: $("restartBtn"),
  copyToast: $("copyToast"),
  injectToast: $("injectToast"),

  // student tools
  modeGrid: $("modeGrid"),

  // hub
  hubList: $("hubList"),
  hubToast: $("hubToast"),
  manualImportBtn: $("manualImportBtn"),
  syllabusImportBtn: $("syllabusImportBtn"),
  manualImportForm: $("manualImportForm"),
  syllabusForm: $("syllabusForm"),
  manualSaveBtn: $("manualSaveBtn"),
  manualCancelBtn: $("manualCancelBtn"),
  syllabusSaveBtn: $("syllabusSaveBtn"),
  syllabusCancelBtn: $("syllabusCancelBtn"),
  syllabusList: $("syllabusList"),

  // history
  historyList: $("historyList"),

  // settings
  setPlatform: $("setPlatform"),
  setTone: $("setTone"),
  setMode: $("setMode"),
  setAutoCopy: $("setAutoCopy"),
  setAutoInsert: $("setAutoInsert"),
  setHumanize: $("setHumanize"),
  setHumanTone: $("setHumanTone"),
  resetSettingsBtn: $("resetSettingsBtn"),
  clearHubBtn: $("clearHubBtn"),
  settingsToast: $("settingsToast"),

  // D2L API settings
  apiBaseUrl: $("apiBaseUrl"),
  apiVersion: $("apiVersion"),
  apiAuthUrl: $("apiAuthUrl"),
  apiTokenUrl: $("apiTokenUrl"),
  apiClientId: $("apiClientId"),
  apiRedirectUri: $("apiRedirectUri"),
  apiScopes: $("apiScopes"),
  apiSaveBtn: $("apiSaveBtn"),
  apiConnectBtn: $("apiConnectBtn"),
  apiTestBtn: $("apiTestBtn"),
  apiSyncBtn: $("apiSyncBtn"),
  apiDisconnectBtn: $("apiDisconnectBtn"),
  apiStatus: $("apiStatus"),

  // Debug
  debugList: $("debugList"),
  debugClearBtn: $("debugClearBtn"),

  // AI Prompt Enhancer
  aiUseEnhancement: $("aiUseEnhancement"),
  aiAutoMatch: $("aiAutoMatch"),
  aiProviderSelect: $("aiProviderSelect"),
  aiKeysList: $("aiKeysList"),
  aiStatus: $("aiStatus"),
  enhanceStatus: $("enhanceStatus"),
  attachmentNotice: $("attachmentNotice"),
  lovableTestBtn: $("lovableTestBtn"),
  lovableTestHint: $("lovableTestHint"),
};

/* ============================================================
   App state
   ============================================================ */
const state = {
  prompt: "",
  category: "general",
  mode: "free",
  modeId: null,
  questions: [],
  qIndex: 0,
  answers: {},
  settings: { ...DEFAULT_SETTINGS },
  activePlatform: null,
  activeTabUrl: null,
  attachedContextId: null,   // selected academic context id (if any)
  attachedFiles: [],         // [{ name, type, size, ok, text, note }]
  aiSettings: { ...(typeof AIProviderClient !== "undefined" ? AIProviderClient.DEFAULT_SETTINGS : {}) },
};

/* ============================================================
   Init
   ============================================================ */
init();

async function init() {
  state.settings = await loadSettings();
  if (typeof AIProviderClient !== "undefined") {
    state.aiSettings = await AIProviderClient.loadSettings();
  }
  applySettingsToUI();
  renderModeGrid();
  await renderHistory();
  await renderHub();
  await renderContextSelect();
  await detectActiveTabPlatform();
  await loadApiSettingsToUI();
  await refreshApiStatus();
  await renderDebugLog();
  await renderAiSettingsUI();
  bindEvents();
}

function bindEvents() {
  // Tabs
  els.tabs.forEach((tab) => {
    tab.addEventListener("click", () => activateTab(tab.dataset.tabTarget));
  });

  // Upgrade flow
  els.startBtn.addEventListener("click", onStartFreeform);
  els.templates.forEach((chip) =>
    chip.addEventListener("click", () => onTemplateChip(chip.dataset.template))
  );
  els.humanizeToggle.addEventListener("change", () => {
    els.humanToneWrap.classList.toggle("hidden", !els.humanizeToggle.checked);
  });
  els.useContextToggle.addEventListener("change", () => {
    const on = els.useContextToggle.checked;
    els.contextSelect.classList.toggle("hidden", !on);
    if (on) {
      // CRITICAL FIX: when toggle flips on, seed attachedContextId from the
      // currently visible <select> value. The change event doesn't fire
      // automatically when the dropdown is built, so without this the
      // selected context was never actually attached to the prompt.
      state.attachedContextId = els.contextSelect.value || null;
      updateContextPreview();
    } else {
      state.attachedContextId = null;
      updateContextPreview();
    }
  });
  els.contextSelect.addEventListener("change", () => {
    state.attachedContextId = els.contextSelect.value || null;
    updateContextPreview();
  });
  els.backBtn.addEventListener("click", onBack);
  els.skipBtn.addEventListener("click", onSkip);

  // File attachments
  if (els.fileInput) {
    els.fileInput.addEventListener("change", onFilesSelected);
  }
  if (els.screenshotBtn) {
    els.screenshotBtn.addEventListener("click", onCaptureScreenshot);
  }

  els.copyBtn.addEventListener("click", onCopyResult);
  els.injectBtn.addEventListener("click", onInjectResult);
  els.regenBtn.addEventListener("click", onRegenerate);
  els.restartBtn.addEventListener("click", onRestart);

  // Hub
  els.manualImportBtn.addEventListener("click", () => toggleForm("manual"));
  els.syllabusImportBtn.addEventListener("click", () => toggleForm("syllabus"));
  els.manualCancelBtn.addEventListener("click", () => toggleForm(null));
  els.syllabusCancelBtn.addEventListener("click", () => toggleForm(null));
  els.manualSaveBtn.addEventListener("click", onManualSave);
  els.syllabusSaveBtn.addEventListener("click", onSyllabusSave);

  // Settings
  [els.setPlatform, els.setTone, els.setMode, els.setHumanTone].forEach((el) =>
    el.addEventListener("change", saveSettingsFromUI)
  );
  [els.setAutoCopy, els.setAutoInsert, els.setHumanize].forEach((el) =>
    el.addEventListener("change", saveSettingsFromUI)
  );
  els.resetSettingsBtn.addEventListener("click", async () => {
    state.settings = { ...DEFAULT_SETTINGS };
    await saveSettings(state.settings);
    applySettingsToUI();
    flashToast(els.settingsToast, "Settings reset ✓", false);
  });
  els.clearHubBtn.addEventListener("click", async () => {
    if (!confirm("Delete all imported D2L assignments? This can't be undone.")) return;
    await clearAllAcademicContexts();
    await renderHub();
    await renderContextSelect();
    flashToast(els.settingsToast, "Imported assignments cleared ✓", false);
  });

  // D2L API Settings
  if (els.apiSaveBtn)       els.apiSaveBtn.addEventListener("click", onApiSaveSettings);
  if (els.apiConnectBtn)    els.apiConnectBtn.addEventListener("click", onApiConnect);
  if (els.apiTestBtn)       els.apiTestBtn.addEventListener("click", onApiTest);
  if (els.apiSyncBtn)       els.apiSyncBtn.addEventListener("click", onApiSync);
  if (els.apiDisconnectBtn) els.apiDisconnectBtn.addEventListener("click", onApiDisconnect);

  // Debug
  if (els.debugClearBtn) els.debugClearBtn.addEventListener("click", async () => {
    await debugLog.clear();
    await renderDebugLog();
  });

  // AI Prompt Enhancer
  if (els.aiUseEnhancement) {
    els.aiUseEnhancement.addEventListener("change", saveAiSettingsFromUI);
  }
  if (els.aiAutoMatch) {
    els.aiAutoMatch.addEventListener("change", saveAiSettingsFromUI);
  }
  if (els.aiProviderSelect) {
    els.aiProviderSelect.addEventListener("change", saveAiSettingsFromUI);
  }
  if (els.lovableTestBtn) {
    els.lovableTestBtn.addEventListener("click", onLovableTest);
  }
}

/* ============================================================
   Tabs
   ============================================================ */
function activateTab(name) {
  els.tabs.forEach((t) => t.classList.toggle("active", t.dataset.tabTarget === name));
  els.panels.forEach((p) => p.classList.toggle("active", p.dataset.tab === name));
  if (name === "recent") renderHistory();
  if (name === "hub") renderHub();
  if (name === "upgrade") renderContextSelect();
  if (name === "settings") { refreshApiStatus(); renderDebugLog(); renderAiSettingsUI(); }
}

/* ============================================================
   Upgrade tab — step navigation
   ============================================================ */
function showStep(name) {
  Object.values(els.steps).forEach((s) => s.classList.remove("active"));
  els.steps[name].classList.add("active");
}

function onTemplateChip(id) {
  const t = TEMPLATES[id];
  if (!t) return;
  els.promptInput.value = t.prompt;
  els.promptInput.focus();
  const len = els.promptInput.value.length;
  els.promptInput.setSelectionRange(len, len);
}

function onStartFreeform() {
  const text = els.promptInput.value.trim();
  if (!text) {
    els.inputError.classList.remove("hidden");
    return;
  }
  els.inputError.classList.add("hidden");

  const def = state.settings.defaultMode;
  if (def && def !== "none" && STUDENT_MODES[def]) {
    startStudentMode(def, text);
  } else {
    startFreeform(text);
  }
}

async function startFreeform(text) {
  state.prompt = text;
  state.mode = "free";
  state.modeId = null;
  state.category = detectCategory(text);
  state.qIndex = 0;
  state.answers = {};
  await loadQuestionsForFlow();
  showStep("questions");
  renderQuestion();
}

async function startStudentMode(modeId, presetPrompt) {
  const mode = STUDENT_MODES[modeId];
  if (!mode) return;
  state.prompt = presetPrompt || els.promptInput.value.trim() || "";
  state.mode = "student";
  state.modeId = modeId;
  state.category = modeId;
  state.qIndex = 0;
  state.answers = {};
  if (!state.prompt) {
    activateTab("upgrade");
    showStep("input");
    els.inputError.textContent = "Type a quick prompt first, then pick a mode.";
    els.inputError.classList.remove("hidden");
    return;
  }
  activateTab("upgrade");
  await loadQuestionsForFlow();
  showStep("questions");
  renderQuestion();
}

/**
 * Try AI-powered dynamic question generation when enabled + a key is available.
 * Falls back to static QUESTION_SETS / STUDENT_MODES.
 */
async function loadQuestionsForFlow() {
  // Resolve attached academic context (used as input to question generation).
  let academicContext = null;
  if (els.useContextToggle && els.useContextToggle.checked) {
    const id = state.attachedContextId || (els.contextSelect && els.contextSelect.value) || null;
    if (id) academicContext = await getAcademicContext(id);
  }

  const aiOn = state.aiSettings && state.aiSettings.useEnhancement;
  let provider = null;
  if (aiOn && typeof AIProviderClient !== "undefined") {
    provider = await AIProviderClient.resolveProvider({ activeTabUrl: state.activeTabUrl });
  }

  // Briefly show "generating" feedback in the questions step.
  els.categoryLabel.textContent = provider ? "Generating tailored questions…" : "";
  els.questionTitle.textContent = "";
  els.optionsContainer.innerHTML = "";

  let result;
  if (provider && typeof DynamicQuestionGenerator !== "undefined") {
    result = await DynamicQuestionGenerator.generate({
      roughPrompt: state.prompt,
      category: state.category,
      mode: state.mode,
      modeId: state.modeId,
      academicContext,
      attachedFiles: state.attachedFiles,
      targetAgent: state.activePlatform && state.activePlatform.name,
    }, provider);
  } else {
    // Pure-static fallback path (no AI key configured).
    const fallback = (state.mode === "student" && STUDENT_MODES[state.modeId])
      ? STUDENT_MODES[state.modeId].questions
      : (QUESTION_SETS[state.category] || QUESTION_SETS.general);
    result = {
      questions: fallback.map((q) => ({
        id: q.id, title: q.title, type: "single",
        options: (q.options || []).map((o) => ({ label: o.label, value: o.value })),
        skipAllowed: true,
      })),
      category: state.category,
      source: "fallback",
    };
  }

  state.questions = result.questions;
  state.questionSource = result.source;
}

function renderQuestion() {
  const q = state.questions[state.qIndex];
  if (!q) { finishInterview(); return; }
  const total = state.questions.length;
  const labelPrefix =
    state.mode === "student"
      ? STUDENT_MODES[state.modeId].label
      : `Detected: ${capitalize(state.category)}`;
  const sourceTag = state.questionSource === "ai" ? " · AI questions" : "";

  els.categoryLabel.textContent = labelPrefix + sourceTag;
  els.questionTitle.textContent = q.title;
  els.stepCounter.textContent = `${state.qIndex + 1} / ${total}`;
  els.progressBar.style.width = `${(state.qIndex / total) * 100}%`;
  els.skipBtn.style.display = q.skipAllowed === false ? "none" : "";

  els.optionsContainer.innerHTML = "";

  if (q.type === "text") {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "select q-text-input";
    input.placeholder = "Type your answer (or skip)…";
    input.value = (state.answers[q.id] && String(state.answers[q.id])) || "";
    els.optionsContainer.appendChild(input);
    const row = document.createElement("div");
    row.className = "q-confirm-row";
    const next = document.createElement("button");
    next.className = "primary-btn";
    next.textContent = "Continue →";
    next.addEventListener("click", () => {
      const v = input.value.trim();
      if (v) state.answers[q.id] = v;
      else delete state.answers[q.id];
      advance();
    });
    row.appendChild(next);
    els.optionsContainer.appendChild(row);
    setTimeout(() => input.focus(), 30);
    return;
  }

  if (q.type === "multi") {
    const selected = new Set(Array.isArray(state.answers[q.id]) ? state.answers[q.id] : []);
    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.className = "option-btn" + (selected.has(opt.value) ? " selected" : "");
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        if (selected.has(opt.value)) selected.delete(opt.value);
        else selected.add(opt.value);
        btn.classList.toggle("selected");
      });
      els.optionsContainer.appendChild(btn);
    });
    // Allow free-text "Other"
    const other = document.createElement("input");
    other.type = "text"; other.className = "select q-text-input";
    other.placeholder = "Add your own answer (optional)…";
    els.optionsContainer.appendChild(other);
    const row = document.createElement("div");
    row.className = "q-confirm-row";
    const next = document.createElement("button");
    next.className = "primary-btn";
    next.textContent = "Continue →";
    next.addEventListener("click", () => {
      const arr = Array.from(selected);
      if (other.value.trim()) arr.push(other.value.trim());
      if (arr.length) state.answers[q.id] = arr;
      else delete state.answers[q.id];
      advance();
    });
    row.appendChild(next);
    els.optionsContainer.appendChild(row);
    return;
  }

  // single-choice (default)
  q.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = opt.label;
    btn.addEventListener("click", () => selectAnswer(q.id, opt.value));
    els.optionsContainer.appendChild(btn);
  });
  // Optional free-text alternative
  const other = document.createElement("input");
  other.type = "text"; other.className = "select q-text-input";
  other.placeholder = "Or type your own answer and press Enter…";
  other.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && other.value.trim()) {
      selectAnswer(q.id, other.value.trim());
    }
  });
  els.optionsContainer.appendChild(other);
}

function selectAnswer(questionId, value) {
  state.answers[questionId] = value;
  advance();
}

function onSkip() { advance(); }

function advance() {
  if (state.qIndex < state.questions.length - 1) {
    state.qIndex += 1;
    renderQuestion();
  } else {
    finishInterview();
  }
}

function onBack() {
  if (state.qIndex === 0) {
    showStep("input");
  } else {
    state.qIndex -= 1;
    renderQuestion();
  }
}

/* ============================================================
   Result
   ============================================================ */
async function finishInterview() {
  els.progressBar.style.width = "100%";

  const humanize = els.humanizeToggle.checked;
  const humanTone = els.humanToneSelect.value;

  // Resolve attached context if user opted in
  let academicContext = null;
  if (els.useContextToggle.checked) {
    const id = state.attachedContextId || els.contextSelect.value || null;
    if (id) academicContext = await getAcademicContext(id);
  }

  // Try AI-powered enhancement when enabled and a key is available.
  const aiOn = state.aiSettings && state.aiSettings.useEnhancement;
  let provider = null;
  if (aiOn && typeof AIProviderClient !== "undefined") {
    provider = await AIProviderClient.resolveProvider({ activeTabUrl: state.activeTabUrl });
  }

  showStep("result");
  setEnhanceStatus(provider ? "Enhancing with " + providerLabel(provider.providerId) + "…" : "", "ai");
  els.resultBox.textContent = "Building your prompt…";

  let result;
  if (typeof PromptEnhancer !== "undefined") {
    result = await PromptEnhancer.enhance({
      roughPrompt: state.prompt,
      category: state.category,
      mode: state.mode,
      modeId: state.modeId,
      answers: state.answers,
      academicContext,
      attachedFiles: state.attachedFiles,
      targetAgent: state.activePlatform && state.activePlatform.name,
      humanize, humanTone,
    }, provider);
  } else {
    // Defensive fallback: original local builder.
    let upgraded;
    if (academicContext) {
      upgraded = buildPromptWithAcademicContext(state.prompt, academicContext, {
        tone: humanTone, format: state.answers.format || "",
      });
    } else {
      upgraded = buildUpgradedPrompt(state.prompt, state.category, state.answers, {
        mode: state.mode, modeId: state.modeId, humanize, humanTone,
      });
    }
    if (state.attachedFiles && state.attachedFiles.length) {
      const block = FileExtract.buildAttachmentBlock(state.attachedFiles);
      if (block) upgraded += "\n\n" + block;
    }
    result = { text: upgraded, source: "local" };
  }

  const upgraded = result.text;

  if (typeof debugLog !== "undefined") {
    // Never log api keys, never log full prompt content here.
    debugLog.push("prompt-built", {
      usedContext: !!academicContext,
      contextId: academicContext && academicContext.id,
      contextTitle: academicContext && academicContext.title,
      attachedFiles: (state.attachedFiles || []).map((f) => f.name),
      enhancement: result.source,
      provider: result.providerId || null,
      questionSource: state.questionSource || "fallback",
    });
  }

  els.resultBox.textContent = upgraded;
  if (result.source === "ai") {
    setEnhanceStatus("✨ Enhanced with " + providerLabel(result.providerId), "ai");
  } else {
    setEnhanceStatus(provider ? "Enhanced locally (provider unavailable)" : "Enhanced locally", "local");
  }
  renderAttachmentNotice();

  await saveToHistory(state.prompt, upgraded);

  if (state.settings.autoCopy) {
    try { await navigator.clipboard.writeText(upgraded); } catch {}
  }
  if (state.settings.autoInsert) {
    autoInject(upgraded);
  }
}

function setEnhanceStatus(text, kind) {
  if (!els.enhanceStatus) return;
  if (!text) {
    els.enhanceStatus.classList.add("hidden");
    els.enhanceStatus.textContent = "";
    return;
  }
  els.enhanceStatus.classList.remove("hidden", "ai", "local");
  els.enhanceStatus.classList.add(kind === "ai" ? "ai" : "local");
  els.enhanceStatus.textContent = text;
}

/* Result step: explain what's attached and what the user must drop in manually. */
function renderAttachmentNotice() {
  const wrap = els.attachmentNotice;
  if (!wrap) return;
  const files = state.attachedFiles || [];
  if (!files.length) {
    wrap.classList.add("hidden");
    wrap.innerHTML = "";
    return;
  }
  const images = files.filter((f) => f.kind === "image");
  const textOk = files.filter((f) => f.kind !== "image" && f.ok);
  const binary = files.filter((f) => f.kind !== "image" && !f.ok);
  const platformName = (state.activePlatform && state.activePlatform.name) || "the AI";

  const lis = [];
  if (textOk.length) {
    lis.push(`<li>📝 ${textOk.length} text file(s) — content is already embedded in the prompt above.</li>`);
  }
  if (images.length) {
    const single = images.length === 1 ? "image" : "images";
    lis.push(`<li>🖼 ${images.length} ${single} — referenced in the prompt. Drag &amp; drop or paste into ${escapeHtml(platformName)} after sending.</li>`);
  }
  if (binary.length) {
    lis.push(`<li>📄 ${binary.length} binary file(s) — listed by name only. Upload them to ${escapeHtml(platformName)} directly.</li>`);
  }
  wrap.innerHTML = `
    <div class="an-title">Attachments (${files.length})</div>
    <ul>${lis.join("")}</ul>
    <div class="an-hint">Browser extensions can't auto-upload files into AI chat sites. The prompt tells the AI exactly what's attached so it knows what to expect.</div>
  `;
  wrap.classList.remove("hidden");
}

function updateContextPreview() {
  const wrap = els.ctxPreview;
  if (!wrap) return;
  const id = state.attachedContextId;
  if (!els.useContextToggle.checked || !id) {
    wrap.classList.add("hidden");
    wrap.innerHTML = "";
    return;
  }
  getAcademicContext(id).then((ctx) => {
    if (!ctx) { wrap.classList.add("hidden"); return; }
    const due = ctx.dueDate ? formatDueDate(ctx.dueDate) : (ctx.dueDateText || "No due date");
    wrap.classList.remove("hidden");
    wrap.innerHTML = `
      <div class="cp-title">${escapeHtml(ctx.title || "Untitled")}</div>
      <div class="cp-meta">${escapeHtml([ctx.courseCode, ctx.courseName].filter(Boolean).join(" · ") || ctx.platform || "")}</div>
      <div class="cp-meta">⏰ ${escapeHtml(due)}</div>
      <div class="cp-meta" style="margin-top:4px;color:#3ddc97;">✓ Will be attached to your prompt</div>
    `;
  });
}

async function onCopyResult() {
  try {
    await navigator.clipboard.writeText(els.resultBox.textContent);
    flashToast(els.copyToast, "Copied to clipboard ✓", false);
  } catch {
    flashToast(els.copyToast, "Couldn't copy automatically — please select and copy manually.", true);
  }
}

function onRegenerate() {
  state.qIndex = 0;
  state.answers = {};
  showStep("questions");
  renderQuestion();
}

function onRestart() {
  els.promptInput.value = "";
  state.attachedFiles = [];
  if (els.fileInput) els.fileInput.value = "";
  renderFileList();
  if (els.attachmentNotice) {
    els.attachmentNotice.classList.add("hidden");
    els.attachmentNotice.innerHTML = "";
  }
  showStep("input");
}

/* ============================================================
   File attachments + screenshots
   ============================================================ */
function showFileError(msg) {
  if (!els.fileAttachError) return;
  if (!msg) {
    els.fileAttachError.classList.add("hidden");
    els.fileAttachError.textContent = "";
    return;
  }
  els.fileAttachError.textContent = msg;
  els.fileAttachError.classList.remove("hidden");
}

async function onFilesSelected(e) {
  showFileError("");
  const picked = Array.from(e.target.files || []);
  if (!picked.length) return;
  await addFilesToAttachments(picked);
  // reset the input so picking the same file again still fires change
  if (els.fileInput) els.fileInput.value = "";
}

async function addFilesToAttachments(picked) {
  // Pending placeholders so the list reacts immediately.
  const placeholders = picked.map((f) => ({
    name: f.name, type: f.type, size: f.size, ok: false, text: "",
    kind: (f.type || "").startsWith("image/") ? "image" : "binary",
    file: f, note: "Reading…", _pending: true,
  }));
  state.attachedFiles = state.attachedFiles.concat(placeholders);
  renderFileList();

  try {
    const extracted = await FileExtract.extractAll(picked);
    const before = state.attachedFiles.length - picked.length;
    state.attachedFiles = state.attachedFiles.slice(0, before).concat(extracted);
    const oversized = extracted.filter((f) => f.size > FileExtract.MAX_FILE_BYTES);
    if (oversized.length) {
      showFileError(`${oversized.length} file(s) exceeded the size limit and won't be processed.`);
    }
  } catch (err) {
    console.error("file extract failed", err);
    showFileError("Couldn't read one or more files.");
  }
  renderFileList();
}

async function onCaptureScreenshot() {
  showFileError("");
  if (els.screenshotBtn) {
    els.screenshotBtn.disabled = true;
    els.screenshotBtn.textContent = "📸 Capturing…";
  }
  try {
    const file = await ScreenshotUtils.captureActiveTab();
    await addFilesToAttachments([file]);
    if (typeof debugLog !== "undefined") {
      debugLog.push("screenshot-captured", { name: file.name, size: file.size });
    }
  } catch (err) {
    showFileError(err && err.message ? err.message : "Could not capture screenshot.");
  } finally {
    if (els.screenshotBtn) {
      els.screenshotBtn.disabled = false;
      els.screenshotBtn.textContent = "📸 Capture screenshot";
    }
  }
}

function removeAttachedFile(idx) {
  state.attachedFiles.splice(idx, 1);
  renderFileList();
}

function renderFileList() {
  const wrap = els.fileList;
  if (!wrap) return;
  if (!state.attachedFiles.length) { wrap.innerHTML = ""; return; }
  wrap.innerHTML = state.attachedFiles.map((f, i) => {
    const sizeStr = f.size ? _humanSizeFmt(f.size) : "";
    const isImage = f.kind === "image";
    const thumb = isImage && f.dataUrl
      ? `<img class="file-thumb" src="${f.dataUrl}" alt="" />`
      : `<div class="file-thumb file-thumb-icon">${isImage ? "🖼" : (f.kind === "binary" ? "📄" : "📝")}</div>`;
    let badge;
    if (f._pending) {
      badge = `<span class="file-badge file-badge-pending">Reading…</span>`;
    } else if (isImage) {
      badge = `<span class="file-badge file-badge-image">Image attached</span>`;
    } else if (f.ok) {
      badge = `<span class="file-badge file-badge-ok">Text extracted · ${(f.text||"").length.toLocaleString()} chars</span>`;
    } else {
      badge = `<span class="file-badge file-badge-warn">Not extracted</span>`;
    }
    const note = !f._pending && f.note
      ? `<div class="${f.ok ? "file-ok" : "file-warn"}">${escapeHtml(f.note)}</div>`
      : "";
    return `
      <div class="file-row">
        ${thumb}
        <div style="min-width:0; flex:1;">
          <div class="file-name">${escapeHtml(f.name)}</div>
          <div class="file-meta">${sizeStr}${sizeStr && badge ? " · " : ""}${badge}</div>
          ${note}
        </div>
        <button class="file-remove" data-idx="${i}" title="Remove">✕</button>
      </div>`;
  }).join("");
  wrap.querySelectorAll(".file-remove").forEach((btn) => {
    btn.addEventListener("click", () => removeAttachedFile(Number(btn.dataset.idx)));
  });
}

function _humanSizeFmt(n) {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}


/* ============================================================
   Multi-AI injection
   ============================================================ */
async function detectActiveTabPlatform() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) return;
    state.activeTabUrl = tab.url;
    state.activePlatform = detectPlatform(tab.url);

    if (state.activePlatform) {
      els.platformBadge.textContent = `${state.activePlatform.icon} ${state.activePlatform.name}`;
      els.platformBadge.classList.add("connected");
      els.injectBtn.textContent = `⚡ Send to ${state.activePlatform.name}`;
    } else {
      els.platformBadge.textContent = "No AI tab";
      els.injectBtn.textContent = "⚡ Send to AI";
    }
  } catch (e) {
    console.warn("platform detect failed", e);
  }
}

async function onInjectResult() { autoInject(els.resultBox.textContent); }

async function autoInject(text) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) {
      return clipboardFallback(text, "No active tab — copied to clipboard instead.");
    }
    const platform = detectPlatform(tab.url);
    if (!platform) {
      return clipboardFallback(text, "This site isn't supported yet — copied to clipboard instead.");
    }

    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, {
        type: "PUA_INJECT_PROMPT", payload: text,
      });
    } catch {
      return clipboardFallback(text, "Couldn't reach the page — refresh the AI tab and try again. Copied to clipboard.");
    }

    if (response && response.ok) {
      const imageHint = await tryStageImageForPaste();
      const suffix = imageHint ? " — image is on your clipboard, press Ctrl/Cmd+V in the chat to paste it." : "";
      flashToast(els.injectToast, `Sent to ${platform.name} ✓${suffix}`, false);
      if (typeof debugLog !== "undefined") {
        debugLog.push("inject-ok", { platform: platform.id, stagedImage: !!imageHint });
      }
    } else {
      const reason = (response && response.reason) || "input-not-found";
      const msg =
        reason === "input-not-found"
          ? "Couldn't find the chat box. Prompt copied to clipboard."
          : "Could not auto-insert. Prompt copied to clipboard instead.";
      clipboardFallback(text, msg);
      if (typeof debugLog !== "undefined") {
        debugLog.push("inject-fallback", { platform: platform.id, reason });
      }
    }
  } catch (err) {
    console.error(err);
    clipboardFallback(text, "Could not auto-insert. Prompt copied to clipboard instead.");
  }
}

async function clipboardFallback(text, message) {
  try { await navigator.clipboard.writeText(text); } catch {}
  flashToast(els.injectToast, message, true);
}

/**
 * Best-effort: if exactly one image is attached, place it on the clipboard
 * so the user can paste it into the AI chat with Ctrl/Cmd+V.
 * Returns the image filename if staged, otherwise null. Never throws.
 */
async function tryStageImageForPaste() {
  try {
    const images = (state.attachedFiles || []).filter((f) => f.kind === "image" && f.dataUrl);
    if (images.length !== 1) return null;
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard || !navigator.clipboard.write) return null;
    const img = images[0];
    const res = await fetch(img.dataUrl);
    const blob = await res.blob();
    if (!blob || !blob.type.startsWith("image/")) return null;
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    return img.name;
  } catch {
    return null;
  }
}

/* ============================================================
   Student Tools tab
   ============================================================ */
function renderModeGrid() {
  els.modeGrid.innerHTML = "";
  Object.entries(STUDENT_MODES).forEach(([id, mode]) => {
    const card = document.createElement("button");
    card.className = "mode-card";
    card.innerHTML = `
      <div class="m-title">${mode.label}</div>
      <div class="m-desc">${mode.description}</div>
    `;
    card.addEventListener("click", () => {
      const text = els.promptInput.value.trim();
      if (!text) {
        activateTab("upgrade");
        showStep("input");
        els.inputError.textContent = `Type a quick prompt first, then tap ${mode.label}.`;
        els.inputError.classList.remove("hidden");
        els.promptInput.focus();
        return;
      }
      startStudentMode(id, text);
    });
    els.modeGrid.appendChild(card);
  });
}

/* ============================================================
   Academic Hub
   ============================================================ */
function toggleForm(which) {
  els.manualImportForm.classList.toggle("hidden", which !== "manual");
  els.syllabusForm.classList.toggle("hidden", which !== "syllabus");
}

async function onManualSave() {
  const dueRaw = $("m_dueDate").value;
  const raw = {
    source: "manual",
    platform: "Manual Import",
    school: $("m_school").value.trim() || "University of Arizona",
    courseName: $("m_courseName").value.trim(),
    courseCode: $("m_courseCode").value.trim(),
    itemType: "assignment",
    title: $("m_title").value.trim(),
    dueDate: dueRaw ? new Date(dueRaw).toISOString() : "",
    dueDateText: dueRaw,
    instructions: $("m_instructions").value.trim(),
    rubric: $("m_rubric").value.trim(),
    pointsPossible: $("m_pointsPossible").value.trim(),
    submissionType: $("m_submissionType").value.trim(),
    sourceUrl: "",
  };
  if (!raw.title) {
    flashToast(els.hubToast, "Title is required.", true);
    return;
  }
  // Route through unified storage so manual saves use the same shape
  // and storage key as D2L scrapes and API syncs.
  const saved = await saveAcademicContextUnified(raw);
  if (typeof debugLog !== "undefined") {
    debugLog.push("manual-save", { id: saved.id, title: saved.title });
  }
  ["m_school","m_courseName","m_courseCode","m_title","m_dueDate","m_instructions","m_rubric","m_pointsPossible","m_submissionType"]
    .forEach((id) => { $(id).value = ""; });
  toggleForm(null);
  await renderHub();
  await renderContextSelect();
  flashToast(els.hubToast, "Saved ✓", false);
}

async function onSyllabusSave() {
  const text = $("s_text").value.trim();
  if (!text) {
    flashToast(els.hubToast, "Paste syllabus text first.", true);
    return;
  }
  const syllabus = {
    id: "syl_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    courseName: $("s_courseName").value.trim() || "Untitled course",
    professor: $("s_professor").value.trim(),
    text,
    importedAt: new Date().toISOString(),
  };
  await saveSyllabus(syllabus);
  $("s_text").value = "";
  $("s_courseName").value = "";
  $("s_professor").value = "";
  toggleForm(null);
  await renderHub();
  flashToast(els.hubToast, "Syllabus saved ✓", false);
}

async function renderHub() {
  // Assignments
  const list = sortByDueDate(await loadAcademicContexts());
  els.hubList.innerHTML = "";
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "hub-empty";
    empty.textContent = "No imported assignments yet. Open a D2L assignment page and click “Import This D2L Assignment”, or paste one manually above.";
    els.hubList.appendChild(empty);
  } else {
    list.forEach((ctx) => els.hubList.appendChild(renderHubItem(ctx)));
  }

  // Syllabi
  const syllabi = await loadSyllabi();
  els.syllabusList.innerHTML = "";
  if (syllabi.length === 0) {
    const empty = document.createElement("div");
    empty.className = "hub-empty";
    empty.textContent = "No syllabi saved yet.";
    els.syllabusList.appendChild(empty);
  } else {
    syllabi.forEach((s) => els.syllabusList.appendChild(renderSyllabusItem(s)));
  }
}

function renderHubItem(ctx) {
  const div = document.createElement("div");
  div.className = "hub-item";
  const urgency = getUrgencyLabel(ctx.dueDate);
  const dueText = ctx.dueDate ? formatDueDate(ctx.dueDate) : (ctx.dueDateText || "No due date");
  const courseLine = [ctx.courseName, ctx.courseCode].filter(Boolean).join(" · ");
  div.innerHTML = `
    <div class="h-head">
      <div>
        <div class="h-title">${escapeHtml(ctx.title || "Untitled assignment")}</div>
        <div class="h-course">${escapeHtml(courseLine || ctx.platform || "")}</div>
        <div class="h-course">⏰ ${escapeHtml(dueText)}</div>
      </div>
      <span class="urgency ${urgency.level}">${urgency.label}</span>
    </div>
    ${ctx.instructions ? `<div class="h-snippet">${escapeHtml(ctx.instructions)}</div>` : ""}
    <div class="h-actions">
      <button class="h-action primary" data-act="generate">⚡ Generate Prompt</button>
      <button class="h-action" data-act="copy">📋 Copy Context</button>
      <button class="h-action" data-act="edit">✏️ Edit</button>
      <button class="h-action danger" data-act="delete">🗑 Delete</button>
    </div>
  `;
  div.querySelector('[data-act="generate"]').addEventListener("click", () => {
    state.attachedContextId = ctx.id;
    els.useContextToggle.checked = true;
    els.contextSelect.classList.remove("hidden");
    activateTab("upgrade");
    showStep("input");
    if (!els.promptInput.value.trim()) {
      els.promptInput.value = `Help me work on this ${ctx.itemType || "assignment"}.`;
    }
    renderContextSelect().then(() => {
      els.contextSelect.value = ctx.id;
    });
    els.promptInput.focus();
  });
  div.querySelector('[data-act="copy"]').addEventListener("click", async () => {
    const text = serializeContext(ctx);
    try {
      await navigator.clipboard.writeText(text);
      flashToast(els.hubToast, "Context copied ✓", false);
    } catch {
      flashToast(els.hubToast, "Could not copy.", true);
    }
  });
  div.querySelector('[data-act="edit"]').addEventListener("click", () => openEditDialog(ctx));
  div.querySelector('[data-act="delete"]').addEventListener("click", async () => {
    if (!confirm("Delete this imported assignment?")) return;
    await deleteAcademicContext(ctx.id);
    await renderHub();
    await renderContextSelect();
  });
  return div;
}

function renderSyllabusItem(s) {
  const div = document.createElement("div");
  div.className = "hub-item";
  div.innerHTML = `
    <div class="h-head">
      <div>
        <div class="h-title">${escapeHtml(s.courseName)}</div>
        ${s.professor ? `<div class="h-course">Prof. ${escapeHtml(s.professor)}</div>` : ""}
      </div>
    </div>
    <div class="h-snippet">${escapeHtml(s.text.slice(0, 240))}${s.text.length > 240 ? "…" : ""}</div>
    <div class="h-actions">
      <button class="h-action danger" data-act="delete">🗑 Delete syllabus</button>
    </div>
  `;
  div.querySelector('[data-act="delete"]').addEventListener("click", async () => {
    if (!confirm("Delete this syllabus?")) return;
    await deleteSyllabus(s.id);
    await renderHub();
  });
  return div;
}

function serializeContext(ctx) {
  const lines = [];
  if (ctx.school)         lines.push(`School: ${ctx.school}`);
  if (ctx.courseName)     lines.push(`Course: ${ctx.courseName}${ctx.courseCode ? ` (${ctx.courseCode})` : ""}`);
  if (ctx.title)          lines.push(`Assignment: ${ctx.title}`);
  if (ctx.dueDate)        lines.push(`Due: ${formatDueDate(ctx.dueDate)}`);
  if (ctx.pointsPossible) lines.push(`Points: ${ctx.pointsPossible}`);
  if (ctx.submissionType) lines.push(`Submission: ${ctx.submissionType}`);
  if (ctx.instructions)   lines.push(`\nInstructions:\n${ctx.instructions}`);
  if (ctx.rubric)         lines.push(`\nRubric:\n${ctx.rubric}`);
  return lines.join("\n");
}

function openEditDialog(ctx) {
  // Quick inline edit: prefill the manual form, then save replaces the existing one.
  toggleForm("manual");
  $("m_school").value          = ctx.school || "";
  $("m_courseName").value      = ctx.courseName || "";
  $("m_courseCode").value      = ctx.courseCode || "";
  $("m_title").value           = ctx.title || "";
  $("m_dueDate").value         = ctx.dueDate ? toLocalDatetimeInput(ctx.dueDate) : "";
  $("m_pointsPossible").value  = ctx.pointsPossible || "";
  $("m_submissionType").value  = ctx.submissionType || "";
  $("m_instructions").value    = ctx.instructions || "";
  $("m_rubric").value          = ctx.rubric || "";

  // Hijack the save handler once
  const handler = async () => {
    const dueRaw = $("m_dueDate").value;
    await updateAcademicContext(ctx.id, {
      school: $("m_school").value.trim(),
      courseName: $("m_courseName").value.trim(),
      courseCode: $("m_courseCode").value.trim(),
      title: $("m_title").value.trim(),
      dueDate: dueRaw ? new Date(dueRaw).toISOString() : "",
      dueDateText: dueRaw,
      pointsPossible: $("m_pointsPossible").value.trim(),
      submissionType: $("m_submissionType").value.trim(),
      instructions: $("m_instructions").value.trim(),
      rubric: $("m_rubric").value.trim(),
    });
    els.manualSaveBtn.removeEventListener("click", handler);
    els.manualSaveBtn.addEventListener("click", onManualSave);
    toggleForm(null);
    await renderHub();
    await renderContextSelect();
    flashToast(els.hubToast, "Updated ✓", false);
  };
  els.manualSaveBtn.removeEventListener("click", onManualSave);
  els.manualSaveBtn.addEventListener("click", handler, { once: true });
}

function toLocalDatetimeInput(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function renderContextSelect() {
  const list = sortByDueDate(await loadAcademicContexts());
  els.contextSelect.innerHTML = "";
  if (list.length === 0) {
    els.ctxAttachWrap.classList.remove("hidden");
    els.ctxAttachHelp.textContent = "No imported assignments yet. Open the Hub tab to import one.";
    els.useContextToggle.checked = false;
    els.useContextToggle.disabled = true;
    els.contextSelect.classList.add("hidden");
    return;
  }
  els.useContextToggle.disabled = false;
  els.ctxAttachWrap.classList.remove("hidden");
  els.ctxAttachHelp.textContent = "Pick an assignment to attach to this prompt.";
  list.forEach((ctx) => {
    const opt = document.createElement("option");
    opt.value = ctx.id;
    // Spec format: [Course Code] - [Title] - Due [date]
    const code = ctx.courseCode || ctx.courseName || ctx.platform || "—";
    const due  = ctx.dueDate
      ? formatDueDate(ctx.dueDate)
      : (ctx.dueDateText || "no due date");
    opt.textContent = `[${code}] - ${ctx.title || "Untitled"} - Due ${due}`;
    els.contextSelect.appendChild(opt);
  });
  if (state.attachedContextId && list.some((c) => c.id === state.attachedContextId)) {
    els.contextSelect.value = state.attachedContextId;
  } else {
    // CRITICAL FIX: keep state in sync with whatever option the
    // browser auto-selected (the first one) so toggling "Use
    // Academic Context" actually attaches something.
    state.attachedContextId = els.contextSelect.value || null;
  }
  if (els.useContextToggle.checked) updateContextPreview();
}

/* ============================================================
   Recent prompts tab
   ============================================================ */
async function renderHistory() {
  const list = await loadHistory();
  els.historyList.innerHTML = "";
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "No saved prompts yet. Upgrade one to get started.";
    els.historyList.appendChild(empty);
    return;
  }
  list.forEach((item) => {
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
      <div class="h-original">📝 ${escapeHtml(truncate(item.original, 90))}</div>
      <div class="h-upgraded">${escapeHtml(truncate(item.upgraded, 220))}</div>
      <div class="history-actions">
        <button class="h-action" data-act="copy">📋 Copy</button>
        <button class="h-action" data-act="reuse">↺ Reuse</button>
        <button class="h-action danger" data-act="delete">🗑 Delete</button>
      </div>
    `;
    div.querySelector('[data-act="copy"]').addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(item.upgraded);
        flashToast(els.copyToast, "Copied ✓", false);
      } catch {}
    });
    div.querySelector('[data-act="reuse"]').addEventListener("click", () => {
      els.resultBox.textContent = item.upgraded;
      activateTab("upgrade");
      showStep("result");
    });
    div.querySelector('[data-act="delete"]').addEventListener("click", async () => {
      await deleteHistoryItem(item.id);
      renderHistory();
    });
    els.historyList.appendChild(div);
  });
}

/* ============================================================
   Settings
   ============================================================ */
function applySettingsToUI() {
  const s = state.settings;
  els.setPlatform.value     = s.defaultPlatform;
  els.setTone.value         = s.defaultTone;
  els.setMode.value         = s.defaultMode;
  els.setAutoCopy.checked   = !!s.autoCopy;
  els.setAutoInsert.checked = !!s.autoInsert;
  els.setHumanize.checked   = !!s.humanize;
  els.setHumanTone.value    = s.humanTone;

  els.humanizeToggle.checked = !!s.humanize;
  els.humanToneSelect.value  = s.humanTone;
  els.humanToneWrap.classList.toggle("hidden", !s.humanize);
}

async function saveSettingsFromUI() {
  state.settings = {
    defaultPlatform: els.setPlatform.value,
    defaultTone:     els.setTone.value,
    defaultMode:     els.setMode.value,
    autoCopy:        els.setAutoCopy.checked,
    autoInsert:      els.setAutoInsert.checked,
    humanize:        els.setHumanize.checked,
    humanTone:       els.setHumanTone.value,
  };
  await saveSettings(state.settings);
  flashToast(els.settingsToast, "Saved ✓", false);
}

/* ============================================================
   Utils
   ============================================================ */
function flashToast(el, msg, isError) {
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle("error", !!isError);
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 2400);
}
function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
function truncate(s, n) { s = s || ""; return s.length > n ? s.slice(0, n) + "…" : s; }
function escapeHtml(s) {
  return (s || "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

/* ============================================================
   D2L API Settings + Sync
   ============================================================ */
async function loadApiSettingsToUI() {
  if (!els.apiBaseUrl) return;
  const s = await D2LApiClient.loadSettings();
  els.apiBaseUrl.value    = s.baseUrl    || "";
  els.apiVersion.value    = s.apiVersion || "1.46";
  els.apiAuthUrl.value    = s.authUrl    || "";
  els.apiTokenUrl.value   = s.tokenUrl   || "";
  els.apiClientId.value   = s.clientId   || "";
  els.apiScopes.value     = (s.scopes && s.scopes.join(" ")) || "core:*:*";
  // Redirect URI is fixed by the extension ID — show it so the user
  // can copy it into D2L's app registration.
  els.apiRedirectUri.value = (typeof D2LAuth !== "undefined" && D2LAuth.getRedirectUri()) || "";
}

async function onApiSaveSettings() {
  const settings = {
    baseUrl:    els.apiBaseUrl.value.trim(),
    apiVersion: els.apiVersion.value.trim() || "1.46",
    authUrl:    els.apiAuthUrl.value.trim(),
    tokenUrl:   els.apiTokenUrl.value.trim(),
    clientId:   els.apiClientId.value.trim(),
    redirectUri: els.apiRedirectUri.value.trim(),
    scopes:     (els.apiScopes.value.trim() || "core:*:*").split(/\s+/),
  };
  await D2LApiClient.saveSettings(settings);
  await debugLog.push("api-settings-saved", { baseUrl: settings.baseUrl });
  flashToast(els.settingsToast, "API settings saved ✓", false);
  await refreshApiStatus();
}

async function onApiConnect() {
  try {
    const s = await D2LApiClient.loadSettings();
    if (!s.authUrl || !s.clientId) {
      throw new Error("Save Authorization URL and Client ID first.");
    }
    const { code } = await D2LAuth.startD2LOAuth({
      authUrl: s.authUrl,
      clientId: s.clientId,
      redirectUri: D2LAuth.getRedirectUri(),
      scopes: s.scopes || ["core:*:*"],
    });
    await debugLog.push("oauth-code-received", { codePreview: code.slice(0, 6) + "…" });
    if (s.tokenUrl) {
      await D2LAuth.exchangeCode({
        tokenUrl: s.tokenUrl,
        clientId: s.clientId,
        redirectUri: D2LAuth.getRedirectUri(),
        code,
      });
      await debugLog.push("oauth-token-exchanged", {});
      flashToast(els.settingsToast, "Connected to D2L ✓", false);
    } else {
      flashToast(els.settingsToast, "Got auth code, but no Token URL set — can't finish.", true);
    }
  } catch (e) {
    await debugLog.push("oauth-error", { msg: e.message });
    flashToast(els.settingsToast, "Connect failed: " + e.message, true);
  }
  await refreshApiStatus();
}

async function onApiTest() {
  try {
    const client = await D2LApiClient.fromStoredSettings();
    if (!client) throw new Error("Not configured. Save settings and connect first.");
    const me = await client.whoami();
    await debugLog.push("api-test-ok", { user: me && (me.UniqueName || me.FirstName) });
    els.apiStatus.textContent = `✅ Connected as ${me.FirstName || me.UniqueName || "user"}`;
    els.apiStatus.classList.remove("err"); els.apiStatus.classList.add("ok");
  } catch (e) {
    await debugLog.push("api-test-err", { msg: e.message });
    els.apiStatus.textContent = "❌ " + e.message;
    els.apiStatus.classList.remove("ok"); els.apiStatus.classList.add("err");
  }
}

async function onApiSync() {
  try {
    flashToast(els.settingsToast, "Syncing…", false);
    const result = await D2LApiSync.syncCoursesAndAssignments();
    await debugLog.push("api-sync-done", result);
    flashToast(
      els.settingsToast,
      `Synced ${result.assignmentsSaved} assignment(s) from ${result.coursesScanned} course(s).`,
      false
    );
    await renderHub();
    await renderContextSelect();
  } catch (e) {
    await debugLog.push("api-sync-err", { msg: e.message });
    flashToast(els.settingsToast, "Sync failed: " + e.message, true);
  }
}

async function onApiDisconnect() {
  await D2LApiClient.clearToken();
  await debugLog.push("api-disconnected", {});
  flashToast(els.settingsToast, "Disconnected ✓", false);
  await refreshApiStatus();
}

async function refreshApiStatus() {
  if (!els.apiStatus) return;
  const settings = await D2LApiClient.loadSettings();
  const token = await D2LApiClient.loadToken();
  if (!settings.baseUrl || !settings.clientId) {
    els.apiStatus.textContent = "⚠️ Not configured. Fill in Base URL, Client ID, and Auth URL.";
    els.apiStatus.classList.remove("ok", "err");
    return;
  }
  if (!token || !token.accessToken) {
    els.apiStatus.textContent = "⚠️ Configured, but not connected. Click Connect D2L.";
    els.apiStatus.classList.remove("ok", "err");
    return;
  }
  els.apiStatus.textContent = "🔗 Token saved. Click Test Connection to verify.";
  els.apiStatus.classList.remove("err"); els.apiStatus.classList.add("ok");
}

/* ============================================================
   Debug panel
   ============================================================ */
async function renderDebugLog() {
  if (!els.debugList) return;
  const events = await debugLog.list();
  els.debugList.innerHTML = "";
  if (!events.length) {
    const empty = document.createElement("div");
    empty.className = "hub-empty";
    empty.textContent = "No debug events yet.";
    els.debugList.appendChild(empty);
    return;
  }
  events.forEach((ev) => {
    const row = document.createElement("div");
    row.className = "debug-row";
    const ts = new Date(ev.ts).toLocaleTimeString();
    const data = ev.data ? JSON.stringify(ev.data) : "";
    row.innerHTML = `
      <div class="debug-evt"><span class="debug-ts">${escapeHtml(ts)}</span> ${escapeHtml(ev.event)}</div>
      ${data ? `<div class="debug-data">${escapeHtml(data)}</div>` : ""}
    `;
    els.debugList.appendChild(row);
  });
}

/* ============================================================
   AI Prompt Enhancer (Settings)
   ============================================================ */
async function renderAiSettingsUI() {
  if (!els.aiKeysList || typeof AIProviderClient === "undefined") return;

  // Toggles + provider select
  const s = state.aiSettings || AIProviderClient.DEFAULT_SETTINGS;
  if (els.aiUseEnhancement) els.aiUseEnhancement.checked = !!s.useEnhancement;
  if (els.aiAutoMatch)      els.aiAutoMatch.checked = !!s.autoMatchActiveTab;
  if (els.aiProviderSelect) els.aiProviderSelect.value = s.provider || "auto";

  const keys = await AIProviderClient.loadKeys();
  els.aiKeysList.innerHTML = "";
  Object.values(AIProviderClient.PROVIDERS).forEach((p) => {
    const has = !!keys[p.id];
    const row = document.createElement("div");
    row.className = "ai-key-row";
    row.innerHTML = `
      <div class="ai-key-head">
        <div class="ai-key-label">${escapeHtml(p.label)}</div>
        <div class="ai-key-status ${has ? "saved" : ""}">${has ? "✓ Key saved · " + escapeHtml(AIProviderClient.maskKey(keys[p.id])) : "No key"}</div>
      </div>
      <div class="ai-key-input-row">
        <input class="select" type="password" placeholder="${escapeHtml(p.keyHint)}" data-prov="${p.id}" />
      </div>
      <div class="ai-key-actions">
        <button class="ghost-btn" data-act="save" data-prov="${p.id}">💾 Save key</button>
        <button class="ghost-btn" data-act="test" data-prov="${p.id}">🧪 Test</button>
        <button class="ghost-btn danger" data-act="remove" data-prov="${p.id}">⏏ Remove</button>
      </div>
      <div class="ai-key-hint" data-prov-hint="${p.id}"></div>
    `;
    els.aiKeysList.appendChild(row);
  });

  // Wire actions
  els.aiKeysList.querySelectorAll("button[data-act]").forEach((btn) => {
    btn.addEventListener("click", () => onAiKeyAction(btn.dataset.act, btn.dataset.prov));
  });

  // Status summary
  const savedCount = Object.values(keys).filter(Boolean).length;
  els.aiStatus.textContent = savedCount
    ? `${savedCount} key${savedCount > 1 ? "s" : ""} saved on this device.`
    : "No keys saved yet. Add one above to enable AI enhancement.";
}

async function onAiKeyAction(action, providerId) {
  const input = els.aiKeysList.querySelector(`input[data-prov="${providerId}"]`);
  const hint = els.aiKeysList.querySelector(`[data-prov-hint="${providerId}"]`);
  const setHint = (msg, ok) => {
    if (!hint) return;
    hint.textContent = msg || "";
    hint.style.color = ok === false ? "var(--danger)" : (ok === true ? "var(--success)" : "var(--muted)");
  };
  try {
    if (action === "save") {
      const v = (input && input.value || "").trim();
      if (!v) { setHint("Paste a key first.", false); return; }
      await AIProviderClient.setKey(providerId, v);
      if (input) input.value = "";
      setHint("Saved.", true);
      await debugLog.push("ai-key-saved", { provider: providerId }); // never logs the key itself
      await renderAiSettingsUI();
    } else if (action === "test") {
      const keys = await AIProviderClient.loadKeys();
      const k = keys[providerId];
      if (!k) { setHint("No key saved to test.", false); return; }
      setHint("Testing…");
      const r = await AIProviderClient.testKey(providerId, k);
      if (r.ok) { setHint("✓ Connection OK.", true); await debugLog.push("ai-key-test-ok", { provider: providerId }); }
      else { setHint("✗ " + (r.error || "Test failed."), false); await debugLog.push("ai-key-test-err", { provider: providerId, msg: r.error }); }
    } else if (action === "remove") {
      if (!confirm("Remove the saved API key for " + AIProviderClient.PROVIDERS[providerId].label + "?")) return;
      await AIProviderClient.removeKey(providerId);
      await debugLog.push("ai-key-removed", { provider: providerId });
      await renderAiSettingsUI();
    }
  } catch (e) {
    setHint(e && e.message ? e.message : "Action failed.", false);
  }
}

async function saveAiSettingsFromUI() {
  if (typeof AIProviderClient === "undefined") return;
  state.aiSettings = {
    provider: els.aiProviderSelect ? els.aiProviderSelect.value : "auto",
    useEnhancement: !!(els.aiUseEnhancement && els.aiUseEnhancement.checked),
    autoMatchActiveTab: !!(els.aiAutoMatch && els.aiAutoMatch.checked),
  };
  await AIProviderClient.saveSettings(state.aiSettings);
  flashToast(els.settingsToast, "AI settings saved ✓", false);
}

/* ============================================================
   Lovable AI helpers (built-in provider)
   ============================================================ */
function providerLabel(id) {
  if (id === "lovable" && typeof LovableAiClient !== "undefined") return LovableAiClient.PROVIDER_LABEL;
  if (typeof AIProviderClient !== "undefined" && AIProviderClient.PROVIDERS[id]) {
    return AIProviderClient.PROVIDERS[id].label;
  }
  return id || "AI";
}

async function onLovableTest() {
  const btn = els.lovableTestBtn;
  const hint = els.lovableTestHint;
  if (!btn || typeof LovableAiClient === "undefined") return;
  const setHint = (msg, ok) => {
    if (!hint) return;
    hint.textContent = msg || "";
    hint.style.color = ok === false ? "var(--danger)" : (ok === true ? "var(--success)" : "var(--muted)");
  };
  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = "Testing…";
  setHint("Reaching Lovable AI…");
  try {
    const r = await LovableAiClient.testConnection();
    if (r.ok) {
      setHint("✓ Lovable AI is reachable.", true);
      if (typeof debugLog !== "undefined") debugLog.push("lovable-ai-ok", { purpose: "test" });
    } else {
      const code = r.code || "error";
      setHint("✗ " + (r.error || "Test failed."), false);
      if (typeof debugLog !== "undefined") {
        const ev = code === "rate_limited" ? "lovable-ai-rate-limited"
                : code === "out_of_credits" ? "lovable-ai-out-of-credits"
                : "lovable-ai-err";
        debugLog.push(ev, { msg: r.error });
      }
    }
  } catch (e) {
    setHint("✗ " + (e && e.message ? e.message : "Test failed."), false);
    if (typeof debugLog !== "undefined") debugLog.push("lovable-ai-err", { msg: e && e.message });
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
}
