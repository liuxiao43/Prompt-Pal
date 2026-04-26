// utils/screenshotUtils.js — capture the active tab as a PNG and turn it
// into a File object that lives only in popup memory. Nothing here touches
// chrome.storage; raw image bytes are NEVER persisted.

const ScreenshotUtils = {
  /**
   * Capture the visible area of the active tab.
   * Returns a File object (image/png) suitable for attachment state.
   * Throws on failure with a friendly message.
   */
  async captureActiveTab() {
    if (!chrome || !chrome.tabs || !chrome.tabs.captureVisibleTab) {
      throw new Error("Screenshot API not available in this browser.");
    }
    const dataUrl = await new Promise((resolve, reject) => {
      // windowId omitted -> current window. format=png keeps quality high.
      chrome.tabs.captureVisibleTab(null, { format: "png" }, (url) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message || "Capture failed"));
          return;
        }
        if (!url) {
          reject(new Error("Empty screenshot — the active tab may be a restricted page."));
          return;
        }
        resolve(url);
      });
    });

    const blob = ScreenshotUtils.dataUrlToBlob(dataUrl);
    const name = ScreenshotUtils.makeFilename();
    return new File([blob], name, { type: "image/png" });
  },

  /** Convert a data: URL (any mime) to a Blob. */
  dataUrlToBlob(dataUrl) {
    const [meta, b64] = String(dataUrl).split(",");
    const mime = (meta.match(/data:([^;]+)/) || [])[1] || "application/octet-stream";
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  },

  /** screenshot-2025-04-26-141233.png */
  makeFilename(now) {
    const d = now || new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const ts =
      d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
      "-" + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
    return `screenshot-${ts}.png`;
  },

  /**
   * Read a File/Blob as a data URL. Used for thumbnail previews.
   * Resolves to "" on failure rather than throwing.
   */
  fileToDataUrl(file) {
    return new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => resolve("");
        reader.readAsDataURL(file);
      } catch {
        resolve("");
      }
    });
  },
};
