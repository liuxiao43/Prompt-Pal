// integrations/ai/lovableAiClient.js — built-in AI provider that proxies
// through the project's Lovable Cloud edge function `enhance-prompt`.
// No user API key needed.
//
// Mirrors the AIProviderClient.chat(...) shape so PromptEnhancer and
// DynamicQuestionGenerator can swap providers without branching everywhere.
//
// PRIVACY: requests go to YOUR project's Supabase edge function. The function
// then calls the Lovable AI gateway server-side. The popup never sees the
// LOVABLE_API_KEY.

const LOVABLE_AI_PROVIDER_ID = "lovable";

// Hardcoded because manifest.json is static and we ship one extension build.
const SUPABASE_URL = "https://cqprkmggmehyaphaurjd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
  "eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxcHJrbWdnbWVoeWFwaGF1cmpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcxNTc4MjQsImV4cCI6MjA5MjczMzgyNH0." +
  "ZbcDdh6ZIIW-JiFDxNitRwV5t6ZfbLQngpEaKjpcD4Q";
const ENHANCE_URL = SUPABASE_URL + "/functions/v1/enhance-prompt";

const LovableAiClient = {
  PROVIDER_ID: LOVABLE_AI_PROVIDER_ID,
  PROVIDER_LABEL: "Lovable AI (built-in)",

  /**
   * Chat call with the same return shape as AIProviderClient.chat.
   * Resolves to: { ok, providerId, text, error?, code? }.
   *
   * @param {object} opts
   * @param {Array<{role,content}>} opts.messages
   * @param {number} [opts.temperature]
   * @param {number} [opts.maxTokens]
   * @param {string} [opts.purpose] — free-form tag for server logs
   */
  async chat({ messages, temperature = 0.4, maxTokens = 1200, purpose } = {}) {
    if (!Array.isArray(messages) || messages.length === 0) {
      return { ok: false, providerId: LOVABLE_AI_PROVIDER_ID, error: "No messages provided." };
    }

    let res;
    try {
      res = await fetch(ENHANCE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Function is deployed with verify_jwt=false but we still send the
          // anon key as Authorization so the request is accepted by Supabase
          // gateway routing.
          Authorization: "Bearer " + SUPABASE_PUBLISHABLE_KEY,
          apikey: SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ messages, temperature, maxTokens, purpose }),
      });
    } catch (err) {
      return {
        ok: false,
        providerId: LOVABLE_AI_PROVIDER_ID,
        code: "network",
        error: "Couldn't reach Lovable AI. Check your internet connection.",
      };
    }

    let data = null;
    try { data = await res.json(); } catch { /* ignore */ }

    if (res.ok) {
      const text = (data && typeof data.text === "string") ? data.text : "";
      return { ok: true, providerId: LOVABLE_AI_PROVIDER_ID, text };
    }

    const msg = (data && typeof data.error === "string" && data.error) ||
                ("Lovable AI " + res.status);
    let code = "error";
    if (res.status === 429) code = "rate_limited";
    else if (res.status === 402) code = "out_of_credits";

    return { ok: false, providerId: LOVABLE_AI_PROVIDER_ID, code, error: msg };
  },

  /** Cheap end-to-end ping so the Test button can show a pass/fail. */
  async testConnection() {
    return this.chat({
      messages: [
        { role: "system", content: "Reply with exactly: ok" },
        { role: "user", content: "ping" },
      ],
      temperature: 0,
      maxTokens: 8,
      purpose: "test",
    });
  },
};

if (typeof window !== "undefined") window.LovableAiClient = LovableAiClient;
