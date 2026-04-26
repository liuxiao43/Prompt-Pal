// platforms.js — supported AI platforms registry + injection helpers
// Loaded by both popup.js and content.js.

const PLATFORMS = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    icon: "🤖",
    match: ["chat.openai.com", "chatgpt.com"],
    inputSelectors: [
      "#prompt-textarea",
      "div[contenteditable='true'].ProseMirror",
      "textarea[data-id='root']",
    ],
    submitSelectors: [
      "button[data-testid='send-button']",
      "button[aria-label*='Send' i]",
    ],
  },
  {
    id: "claude",
    name: "Claude",
    icon: "🧡",
    match: ["claude.ai"],
    inputSelectors: [
      "div[contenteditable='true'].ProseMirror",
      "div[contenteditable='true']",
    ],
    submitSelectors: ["button[aria-label*='Send' i]"],
  },
  {
    id: "gemini",
    name: "Gemini",
    icon: "✨",
    match: ["gemini.google.com", "bard.google.com"],
    inputSelectors: [
      "rich-textarea div.ql-editor[contenteditable='true']",
      "div.ql-editor[contenteditable='true']",
      "rich-textarea div[contenteditable='true']",
    ],
    submitSelectors: ["button[aria-label*='Send' i]"],
  },
  {
    id: "copilot",
    name: "Copilot",
    icon: "🪟",
    match: ["copilot.microsoft.com", "bing.com/chat"],
    inputSelectors: [
      "#userInput",
      "textarea[placeholder*='Message' i]",
      "textarea[placeholder*='Ask' i]",
      "div[contenteditable='true']",
    ],
    submitSelectors: [
      "button[aria-label*='Submit' i]",
      "button[type='submit']",
    ],
  },
  {
    id: "perplexity",
    name: "Perplexity",
    icon: "🔎",
    match: ["perplexity.ai"],
    inputSelectors: [
      "textarea[placeholder*='Ask' i]",
      "textarea[placeholder*='Follow' i]",
      "textarea",
    ],
    submitSelectors: ["button[aria-label*='Submit' i]"],
  },
];

/** Detect which platform a URL/hostname belongs to. */
function detectPlatform(urlOrHost) {
  if (!urlOrHost) return null;
  const s = String(urlOrHost).toLowerCase();
  for (const p of PLATFORMS) {
    if (p.match.some((m) => s.includes(m))) return p;
  }
  return null;
}

/** Find the first matching input element on the page for a given platform. */
function findInputElement(platform) {
  if (!platform) return null;
  for (const sel of platform.inputSelectors) {
    const el = document.querySelector(sel);
    if (el) return el;
  }
  return null;
}

/** Set value on a controlled <textarea> in a way React/Vue picks up. */
function setNativeValue(el, value) {
  const proto = Object.getPrototypeOf(el);
  const desc = Object.getOwnPropertyDescriptor(proto, "value");
  const setter = desc && desc.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Replace contents of a contenteditable element with the given text. */
function setContentEditable(el, value) {
  el.focus();
  el.innerHTML = "";
  const p = document.createElement("p");
  p.textContent = value;
  el.appendChild(p);
  // Move caret to the end
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  el.dispatchEvent(
    new InputEvent("input", { bubbles: true, data: value, inputType: "insertText" })
  );
}

/**
 * Insert a prompt into the current page's chat input.
 * Returns { ok, reason }. Caller is responsible for clipboard fallback.
 */
function insertPrompt(platform, text) {
  try {
    if (!platform) return { ok: false, reason: "unsupported" };
    const el = findInputElement(platform);
    if (!el) return { ok: false, reason: "input-not-found" };

    if (el.tagName === "TEXTAREA") {
      setNativeValue(el, text);
    } else if (el.isContentEditable) {
      setContentEditable(el, text);
    } else {
      return { ok: false, reason: "unsupported-element" };
    }
    el.focus();
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: "exception:" + (err && err.message) };
  }
}
