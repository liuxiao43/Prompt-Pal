// content.js — runs on supported AI sites and injects upgraded prompts.
// Relies on platforms.js (loaded just before this file via manifest).

(function () {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== "PUA_INJECT_PROMPT") return false;

    const platform =
      detectPlatform(location.hostname) || detectPlatform(location.href);
    const result = insertPrompt(platform, msg.payload || "");
    sendResponse(result);
    return true;
  });
})();
