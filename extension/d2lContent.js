// d2lContent.js — runs only on D2L pages. Listens for an "extract" message
// from the popup, parses the visible page, and returns an academic context.
// It also injects a small floating "Import This D2L Assignment" button so
// students can save context with one click while browsing D2L.

(function () {
  if (window.__pua_d2l_loaded) return;
  window.__pua_d2l_loaded = true;

  const log = (event, data) => {
    if (typeof debugLog !== "undefined") {
      try { debugLog.push("d2l/" + event, data); } catch {}
    }
  };

  // ===== Floating import button =====
  function buildFloatingButton() {
    const det = detectD2LPageType(location.href, document);
    if (!det.isD2L) return;
    if (document.getElementById("pua-d2l-import-btn")) return;

    const wrap = document.createElement("div");
    wrap.id = "pua-d2l-import-btn";
    wrap.style.cssText = `
      position: fixed; right: 18px; bottom: 18px; z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;
    wrap.innerHTML = `
      <button id="pua-d2l-import-go" style="
        background: linear-gradient(135deg, #7c5cff, #00d4ff);
        color: white; border: none; border-radius: 999px;
        padding: 10px 16px; font-size: 13px; font-weight: 600;
        box-shadow: 0 4px 18px rgba(124,92,255,0.5); cursor: pointer;
      ">⬆ Import This D2L Assignment</button>
      <div id="pua-d2l-toast" style="
        display:none; margin-top:8px; padding:10px 12px;
        background:#1c2230; color:#e7ecf3; border:1px solid #242a38;
        border-radius:10px; font-size:12px; max-width:280px; line-height:1.45;
      "></div>
    `;
    document.body.appendChild(wrap);

    const btn = wrap.querySelector("#pua-d2l-import-go");
    const toast = wrap.querySelector("#pua-d2l-toast");
    const showToast = (html, isError) => {
      toast.style.display = "block";
      toast.style.borderColor = isError ? "#ff6b6b" : "#3ddc97";
      toast.innerHTML = html;
    };

    btn.addEventListener("click", async () => {
      log("click-import", { url: location.href });
      const result = D2LAdapter.extractFromCurrentPage();
      log("extract-result", {
        success: result.success, error: result.error,
        score: result.debug && result.debug.extractionScore,
        keyFields: result.debug && result.debug.keyFields,
      });

      if (!result.success) {
        // DO NOT save. Show real failure message.
        showToast(
          `<strong>Import failed.</strong> ${escapeHtml(result.error || "Unknown error.")}`,
          true
        );
        return;
      }

      try {
        const saved = await saveAcademicContextUnified(result.assignment);
        log("save-ok", { id: saved.id, title: saved.title });
        const missing = (saved.missing || []).filter(Boolean);
        const missingNote = missing.length
          ? ` <span style="color:#ffc35b">Missing: ${escapeHtml(missing.join(", "))}.</span> ` +
            `You can fill them in from the Academic Hub.`
          : "";
        showToast(
          `<strong>Imported ✓</strong><br>${escapeHtml(saved.title || "Untitled")}${missingNote}`,
          false
        );
      } catch (err) {
        log("save-fail", { error: err && err.message });
        showToast(`<strong>Could not save.</strong> ${escapeHtml(err && err.message || "")}`, true);
      }
    });
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  }

  // Wait for D2L's heavy SPA to render, then add the button.
  if (document.readyState === "complete") {
    setTimeout(buildFloatingButton, 800);
  } else {
    window.addEventListener("load", () => setTimeout(buildFloatingButton, 800));
  }

  // ===== Message listener (popup -> content) =====
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg) return false;
    if (msg.type === "PUA_D2L_DETECT") {
      sendResponse(detectD2LPageType(location.href, document));
      return true;
    }
    if (msg.type === "PUA_D2L_EXTRACT") {
      sendResponse(D2LAdapter.extractFromCurrentPage());
      return true;
    }
    return false;
  });
})();
