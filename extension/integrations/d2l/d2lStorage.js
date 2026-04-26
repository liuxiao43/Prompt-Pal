// d2lStorage.js — local persistence for academic context.
// Uses chrome.storage.local. Privacy-first: never leaves the device.

const ACADEMIC_CONTEXT_KEY = "pua_academic_context";
const SYLLABUS_KEY = "pua_syllabi";

function loadAcademicContexts() {
  return new Promise((resolve) => {
    chrome.storage.local.get([ACADEMIC_CONTEXT_KEY], (data) => {
      resolve(data[ACADEMIC_CONTEXT_KEY] || []);
    });
  });
}

function saveAcademicContext(ctx) {
  return new Promise((resolve) => {
    chrome.storage.local.get([ACADEMIC_CONTEXT_KEY], (data) => {
      const list = data[ACADEMIC_CONTEXT_KEY] || [];
      list.unshift(ctx);
      // Cap to keep storage tidy
      const trimmed = list.slice(0, 50);
      chrome.storage.local.set({ [ACADEMIC_CONTEXT_KEY]: trimmed }, () => resolve(ctx));
    });
  });
}

function updateAcademicContext(id, patch) {
  return new Promise((resolve) => {
    chrome.storage.local.get([ACADEMIC_CONTEXT_KEY], (data) => {
      const list = (data[ACADEMIC_CONTEXT_KEY] || []).map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      );
      chrome.storage.local.set({ [ACADEMIC_CONTEXT_KEY]: list }, () =>
        resolve(list.find((c) => c.id === id))
      );
    });
  });
}

function deleteAcademicContext(id) {
  return new Promise((resolve) => {
    chrome.storage.local.get([ACADEMIC_CONTEXT_KEY], (data) => {
      const list = (data[ACADEMIC_CONTEXT_KEY] || []).filter((c) => c.id !== id);
      chrome.storage.local.set({ [ACADEMIC_CONTEXT_KEY]: list }, resolve);
    });
  });
}

function getAcademicContext(id) {
  return loadAcademicContexts().then((list) => list.find((c) => c.id === id));
}

function clearAllAcademicContexts() {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [ACADEMIC_CONTEXT_KEY]: [] }, resolve);
  });
}

// ===== Syllabi =====
function loadSyllabi() {
  return new Promise((resolve) => {
    chrome.storage.local.get([SYLLABUS_KEY], (data) =>
      resolve(data[SYLLABUS_KEY] || [])
    );
  });
}
function saveSyllabus(syllabus) {
  return new Promise((resolve) => {
    chrome.storage.local.get([SYLLABUS_KEY], (data) => {
      const list = data[SYLLABUS_KEY] || [];
      list.unshift(syllabus);
      chrome.storage.local.set({ [SYLLABUS_KEY]: list.slice(0, 20) }, () => resolve(syllabus));
    });
  });
}
function deleteSyllabus(id) {
  return new Promise((resolve) => {
    chrome.storage.local.get([SYLLABUS_KEY], (data) => {
      const list = (data[SYLLABUS_KEY] || []).filter((s) => s.id !== id);
      chrome.storage.local.set({ [SYLLABUS_KEY]: list }, resolve);
    });
  });
}
