// d2lAuth.js — OAuth 2.0 helper for Brightspace, using chrome.identity.
//
// PREREQUISITES (the user must do this themselves — we cannot do it for them):
//   1. Their institution's D2L admin must register an OAuth 2.0 client
//      via Brightspace Manage Extensibility.
//   2. The redirect URI MUST be the extension's chromiumapp.org URL —
//      printed by D2LAuth.getRedirectUri() — and registered with D2L.
//   3. The institution must grant the requested scopes.
//
// Browser extensions are PUBLIC clients: do NOT store a client secret.

const D2LAuth = {
  /** The redirect URI the user must register with D2L. */
  getRedirectUri() {
    if (typeof chrome === "undefined" || !chrome.identity) return "";
    return chrome.identity.getRedirectURL("d2l");
  },

  /**
   * Start the Authorization Code flow. Brightspace returns
   * `?code=...` to the redirect URI; we stop there.
   *
   * To exchange the code for an access_token, you would normally POST
   * to the institution's token endpoint with PKCE. Because every D2L
   * deployment has its own token URL and PKCE config, we expose a
   * separate `exchangeCode(...)` method the user can wire up once
   * they have those values from their D2L admin.
   *
   * @param {object} cfg { authUrl, clientId, redirectUri, scopes[] }
   * @returns {Promise<{ code: string, state?: string, fullUrl: string }>}
   */
  async startD2LOAuth({ authUrl, clientId, redirectUri, scopes }) {
    if (!authUrl || !clientId || !redirectUri) {
      throw new Error("D2L OAuth requires authUrl, clientId, and redirectUri.");
    }
    if (typeof chrome === "undefined" || !chrome.identity) {
      throw new Error("chrome.identity is unavailable. Reload the extension.");
    }

    const url = new URL(authUrl);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    if (scopes && scopes.length) url.searchParams.set("scope", scopes.join(" "));
    const state = Math.random().toString(36).slice(2);
    url.searchParams.set("state", state);

    const redirectResponse = await new Promise((resolve, reject) => {
      chrome.identity.launchWebAuthFlow(
        { url: url.toString(), interactive: true },
        (responseUrl) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message || "OAuth flow cancelled"));
          } else if (!responseUrl) {
            reject(new Error("OAuth flow returned no redirect URL."));
          } else {
            resolve(responseUrl);
          }
        }
      );
    });

    const out = new URL(redirectResponse);
    const code  = out.searchParams.get("code");
    const gotState = out.searchParams.get("state");
    const err  = out.searchParams.get("error");
    if (err)  throw new Error("D2L returned error: " + err);
    if (!code) throw new Error("No authorization code in redirect.");
    if (gotState && gotState !== state) throw new Error("OAuth state mismatch.");

    return { code, state: gotState, fullUrl: redirectResponse };
  },

  /**
   * Exchange an authorization code for an access token. Endpoint and
   * PKCE settings vary by institution — supply them from Settings.
   * If your D2L admin enabled implicit / "no-secret" code flow with
   * PKCE this works; otherwise the institution must give you a token
   * endpoint that accepts public clients.
   */
  async exchangeCode({ tokenUrl, clientId, redirectUri, code, codeVerifier }) {
    if (!tokenUrl) throw new Error("tokenUrl required for code exchange.");
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
    });
    if (codeVerifier) body.set("code_verifier", codeVerifier);

    const r = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!r.ok) {
      const t = await r.text().catch(() => "");
      throw new Error(`Token exchange failed (${r.status}): ${t.slice(0, 200)}`);
    }
    const json = await r.json();
    const token = {
      accessToken: json.access_token,
      refreshToken: json.refresh_token || null,
      tokenType: json.token_type || "Bearer",
      expiresAt: json.expires_in ? Date.now() + json.expires_in * 1000 : null,
      issuedAt: Date.now(),
    };
    await new Promise((resolve) =>
      chrome.storage.local.set({ pua_d2l_oauth: token }, resolve)
    );
    return token;
  },
};

if (typeof window !== "undefined") window.D2LAuth = D2LAuth;
