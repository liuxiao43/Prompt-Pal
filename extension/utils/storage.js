// utils/storage.js — unified normalize + save for academic contexts.
// All save paths (D2L scrape, manual form, syllabus, future API)
// route through normalizeAcademicContext() + saveAcademicContextUnified().
//
// Loaded as a classic <script> in popup.html and as a content_script
// on D2L pages, so we expose globals — no ES modules.

const ACADEMIC_CONTEXT_KEY_V2 = "pua_academic_context"; // same key as before so old data loads

/** Stable, dependency-free UUID. Uses crypto.randomUUID when available. */
function _uuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "ctx_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
}

/**
 * Coerce any partial input into the canonical academic-context shape.
 * Strings are trimmed; missing fields become "".
 */
function normalizeAcademicContext(raw) {
  raw = raw || {};
  const trim = (v) => (typeof v === "string" ? v.trim() : v || "");
  return {
    id:              raw.id || _uuid(),
    source:          raw.source || (raw.platform === "Manual Import" ? "manual" : "manual"),
    platform:        raw.platform || "Manual Import",
    school:          trim(raw.school) || "University of Arizona",
    courseName:      trim(raw.courseName),
    courseCode:      trim(raw.courseCode),
    itemType:        raw.itemType || "assignment",
    title:           trim(raw.title),
    dueDate:         raw.dueDate || "",          // ISO string preferred
    dueDateText:     raw.dueDateText || raw.dueDate || "",
    instructions:    trim(raw.instructions),
    rubric:          trim(raw.rubric),
    pointsPossible:  trim(raw.pointsPossible),
    submissionType:  trim(raw.submissionType),
    sourceUrl:       raw.sourceUrl || "",
    importedAt:      raw.importedAt || new Date().toISOString(),
    updatedAt:       raw.updatedAt || "",
    missing:         Array.isArray(raw.missing) ? raw.missing : [],
  };
}

/**
 * Save (insert or replace by id). Returns the normalized object that was stored.
 * Single source of truth — D2L scrape, manual save, and future API sync all call this.
 */
async function saveAcademicContextUnified(rawContext) {
  const normalized = normalizeAcademicContext(rawContext);
  return new Promise((resolve, reject) => {
    chrome.storage.local.get([ACADEMIC_CONTEXT_KEY_V2], (data) => {
      const list = data[ACADEMIC_CONTEXT_KEY_V2] || [];
      const filtered = list.filter((c) => c.id !== normalized.id);
      const updated = [normalized, ...filtered].slice(0, 100);
      chrome.storage.local.set({ [ACADEMIC_CONTEXT_KEY_V2]: updated }, () => {
        if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
        else resolve(normalized);
      });
    });
  });
}

async function getAcademicContextsUnified() {
  return new Promise((resolve) => {
    chrome.storage.local.get([ACADEMIC_CONTEXT_KEY_V2], (data) => {
      resolve(data[ACADEMIC_CONTEXT_KEY_V2] || []);
    });
  });
}

async function deleteAcademicContextUnified(id) {
  return new Promise((resolve) => {
    chrome.storage.local.get([ACADEMIC_CONTEXT_KEY_V2], (data) => {
      const list = (data[ACADEMIC_CONTEXT_KEY_V2] || []).filter((c) => c.id !== id);
      chrome.storage.local.set({ [ACADEMIC_CONTEXT_KEY_V2]: list }, resolve);
    });
  });
}
