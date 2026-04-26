// integrations/ai/aiProviderClient.js — unified client for user-provided
// AI provider API keys (OpenAI / Anthropic / Google / Perplexity).
//
// Loaded as a classic <script> in popup.html. Exposes window.AIProviderClient.
//
// PRIVACY:
//   - Keys live ONLY in chrome.storage.local under AI_KEYS_KEY.
//   - Keys are NEVER logged, never written to history, never echoed in
//     debug events, never put into prompt text.
//   - Networking is fetch() straight from the popup. No third party.

const AI_KEYS_KEY     = "pua_ai_keys";       // { openai, anthropic, google, perplexity }
const AI_SETTINGS_KEY = "pua_ai_settings";   // { provider, useEnhancement, autoMatchActiveTab }

const AI_PROVIDERS = {
  openai: {
    id: "openai",
    label: "GPT (OpenAI)",
    hostMatch: ["chat.openai.com", "chatgpt.com"],
    defaultModel: "gpt-4o-mini",
    keyHint: "Starts with sk-…",
  },
  anthropic: {
    id: "anthropic",
    label: "Claude (Anthropic)",
    hostMatch: ["claude.ai"],
    defaultModel: "claude-3-5-haiku-20241022",
    keyHint: "Starts with sk-ant-…",
  },
  google: {
    id: "google",
    label: "Gemini (Google)",
    hostMatch: ["gemini.google.com", "bard.google.com"],
    defaultModel: "gemini-2.0-flash",
    keyHint: "Google AI Studio API key",
  },
  perplexity: {
    id: "perplexity",
    label: "Perplexity",
    hostMatch: ["perplexity.ai"],
    defaultModel: "sonar",
    keyHint: "Starts with pplx-…",
  },
};

const DEFAULT_AI_SETTINGS = {
  provider: "lovable",       // lovable | auto | openai | anthropic | google | perplexity
  useEnhancement: true,      // master switch for AI enhancement (on by default — Lovable AI works without a key)
  autoMatchActiveTab: true,  // pick provider matching the active AI tab if key exists
};

const AIProviderClient = {
  PROVIDERS: AI_PROVIDERS,
  DEFAULT_SETTINGS: DEFAULT_AI_SETTINGS,

  /* ---------- Settings ---------- */
  async loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([AI_SETTINGS_KEY], (data) => {
        resolve({ ...DEFAULT_AI_SETTINGS, ...(data[AI_SETTINGS_KEY] || {}) });
      });
    });
  },
  async saveSettings(settings) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [AI_SETTINGS_KEY]: settings }, resolve);
    });
  },

  /* ---------- Keys ---------- */
  async loadKeys() {
    return new Promise((resolve) => {
      chrome.storage.local.get([AI_KEYS_KEY], (data) => {
        resolve(data[AI_KEYS_KEY] || {});
      });
    });
  },
  async setKey(providerId, key) {
    if (!AI_PROVIDERS[providerId]) throw new Error("Unknown provider");
    const trimmed = String(key || "").trim();
    if (!trimmed) throw new Error("Key is empty");
    const all = await this.loadKeys();
    all[providerId] = trimmed;
    return new Promise((resolve) => {
      chrome.storage.local.set({ [AI_KEYS_KEY]: all }, () => resolve(true));
    });
  },
  async removeKey(providerId) {
    const all = await this.loadKeys();
    delete all[providerId];
    return new Promise((resolve) => {
      chrome.storage.local.set({ [AI_KEYS_KEY]: all }, () => resolve(true));
    });
  },
  async hasKey(providerId) {
    const all = await this.loadKeys();
    return !!all[providerId];
  },

  /** UI-safe masked preview, e.g. "sk-…3f2a". Never returns the full key. */
  maskKey(key) {
    if (!key) return "";
    const k = String(key);
    if (k.length <= 8) return "••••";
    return k.slice(0, 3) + "…" + k.slice(-4);
  },

  /* ---------- Provider resolution ---------- */
  /**
   * Decide which provider to use for this request.
   * Returns { providerId, key } or null when nothing is usable.
   */
  async resolveProvider({ activeTabUrl } = {}) {
    const settings = await this.loadSettings();
    const keys = await this.loadKeys();

    // Lovable AI: built-in provider, no key required.
    if (settings.provider === "lovable") {
      return { providerId: "lovable", key: null };
    }

    // Auto-detect from active tab when allowed.
    if (settings.autoMatchActiveTab && activeTabUrl) {
      const url = String(activeTabUrl).toLowerCase();
      for (const p of Object.values(AI_PROVIDERS)) {
        if (p.hostMatch.some((h) => url.includes(h)) && keys[p.id]) {
          return { providerId: p.id, key: keys[p.id] };
        }
      }
    }
    // Manual selection.
    if (settings.provider !== "auto" && keys[settings.provider]) {
      return { providerId: settings.provider, key: keys[settings.provider] };
    }
    // First available BYO key as a last resort.
    for (const p of Object.values(AI_PROVIDERS)) {
      if (keys[p.id]) return { providerId: p.id, key: keys[p.id] };
    }
    // Final fallback: built-in Lovable AI so flow always works.
    return { providerId: "lovable", key: null };
  },

  /* ---------- Chat completion (unified surface) ----------
   * messages: [{ role: 'system'|'user'|'assistant', content: string }]
   * Returns: { ok, providerId, text, error? }
   * NEVER throws with the key in the message.
   */
  async chat({ providerId, key, messages, temperature = 0.4, maxTokens = 1200 }) {
    if (!AI_PROVIDERS[providerId]) return { ok: false, error: "Unknown provider" };
    if (!key) return { ok: false, error: "Missing API key" };
    try {
      let text = "";
      if (providerId === "openai") {
        text = await this._openaiChat({ key, messages, temperature, maxTokens });
      } else if (providerId === "anthropic") {
        text = await this._anthropicChat({ key, messages, temperature, maxTokens });
      } else if (providerId === "google") {
        text = await this._googleChat({ key, messages, temperature, maxTokens });
      } else if (providerId === "perplexity") {
        text = await this._perplexityChat({ key, messages, temperature, maxTokens });
      }
      return { ok: true, providerId, text };
    } catch (err) {
      // Strip anything that looks like a key from the error message just in case.
      const safe = this._sanitizeError(err && err.message ? err.message : String(err), key);
      return { ok: false, providerId, error: safe };
    }
  },

  /** Test a key by sending a tiny ping. Returns { ok, error? }. */
  async testKey(providerId, key) {
    const r = await this.chat({
      providerId, key,
      messages: [
        { role: "system", content: "Reply with the single word: ok" },
        { role: "user", content: "ping" },
      ],
      temperature: 0,
      maxTokens: 5,
    });
    if (!r.ok) return { ok: false, error: r.error };
    return { ok: true };
  },

  /* ---------- Provider implementations ---------- */
  async _openaiChat({ key, messages, temperature, maxTokens }) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify({
        model: AI_PROVIDERS.openai.defaultModel,
        messages, temperature, max_tokens: maxTokens,
      }),
    });
    if (!res.ok) {
      let detail = "";
      try { const j = await res.json(); detail = (j && j.error && j.error.message) || ""; } catch { /* ignore */ }
      throw new Error("OpenAI " + res.status + (detail ? ": " + detail.slice(0, 200) : ""));
    }
    const data = await res.json();
    return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
  },

  async _anthropicChat({ key, messages, temperature, maxTokens }) {
    // Anthropic wants system as a top-level field.
    const sys = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const conv = messages.filter((m) => m.role !== "system").map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content,
    }));
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: AI_PROVIDERS.anthropic.defaultModel,
        max_tokens: maxTokens,
        temperature,
        system: sys || undefined,
        messages: conv,
      }),
    });
    if (!res.ok) {
      let detail = "";
      try { const j = await res.json(); detail = (j && j.error && j.error.message) || ""; } catch { /* ignore */ }
      throw new Error("Anthropic " + res.status + (detail ? ": " + detail.slice(0, 200) : ""));
    }
    const data = await res.json();
    return (data.content && data.content[0] && data.content[0].text) || "";
  },

  async _googleChat({ key, messages, temperature, maxTokens }) {
    // Gemini REST: use systemInstruction for system, alternate user/model for the rest.
    const sys = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const rest = messages.filter((m) => m.role !== "system");
    const contents = rest.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.content || "") }],
    }));
    // Ensure at least one user turn; Gemini 400s on empty contents.
    if (contents.length === 0) {
      contents.push({ role: "user", parts: [{ text: sys || "ping" }] });
    }
    const body = {
      contents,
      generationConfig: { temperature, maxOutputTokens: maxTokens },
    };
    if (sys) body.systemInstruction = { parts: [{ text: sys }] };

    const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
      AI_PROVIDERS.google.defaultModel + ":generateContent?key=" + encodeURIComponent(key);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      // Surface Google's actual error so the user (and debug log) can see why.
      let detail = "";
      try {
        const errJson = await res.json();
        detail = (errJson && errJson.error && errJson.error.message) || "";
      } catch {
        try { detail = await res.text(); } catch { /* ignore */ }
      }
      throw new Error("Gemini " + res.status + (detail ? ": " + detail.slice(0, 200) : ""));
    }
    const data = await res.json();
    const parts = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    return (parts && parts[0] && parts[0].text) || "";
  },

  async _perplexityChat({ key, messages, temperature, maxTokens }) {
    const res = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify({
        model: AI_PROVIDERS.perplexity.defaultModel,
        messages, temperature, max_tokens: maxTokens,
      }),
    });
    if (!res.ok) {
      let detail = "";
      try { const j = await res.json(); detail = (j && j.error && j.error.message) || ""; } catch { /* ignore */ }
      throw new Error("Perplexity " + res.status + (detail ? ": " + detail.slice(0, 200) : ""));
    }
    const data = await res.json();
    return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
  },

  /** Defensive: if any provider error happens to echo the key, redact it. */
  _sanitizeError(message, key) {
    if (!message) return "Request failed";
    let m = String(message);
    if (key) m = m.split(key).join("[redacted]");
    return m;
  },
};

// Make available on window for popup.js (classic script env).
if (typeof window !== "undefined") window.AIProviderClient = AIProviderClient;
