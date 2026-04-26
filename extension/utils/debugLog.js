// utils/debugLog.js — small ring-buffer logger for the Settings → Debug panel.
// Helps diagnose why an import failed or which context was attached to a prompt.

const DEBUG_LOG_KEY = "pua_debug_log";
const DEBUG_LOG_MAX = 25;

const debugLog = {
  async push(event, data) {
    return new Promise((resolve) => {
      chrome.storage.local.get([DEBUG_LOG_KEY], (store) => {
        const list = store[DEBUG_LOG_KEY] || [];
        list.unshift({
          ts: new Date().toISOString(),
          event: String(event || "event"),
          data: data == null ? null : safeShallow(data),
        });
        const trimmed = list.slice(0, DEBUG_LOG_MAX);
        chrome.storage.local.set({ [DEBUG_LOG_KEY]: trimmed }, resolve);
      });
    });
  },
  async list() {
    return new Promise((resolve) => {
      chrome.storage.local.get([DEBUG_LOG_KEY], (store) =>
        resolve(store[DEBUG_LOG_KEY] || [])
      );
    });
  },
  async clear() {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [DEBUG_LOG_KEY]: [] }, resolve);
    });
  },
};

/** Truncate long strings so the log doesn't balloon. */
function safeShallow(obj) {
  if (typeof obj === "string") return obj.length > 240 ? obj.slice(0, 240) + "…" : obj;
  if (typeof obj !== "object" || obj === null) return obj;
  const out = {};
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === "string") out[k] = v.length > 160 ? v.slice(0, 160) + "…" : v;
    else if (typeof v === "object" && v !== null) out[k] = "[object]";
    else out[k] = v;
  }
  return out;
}
