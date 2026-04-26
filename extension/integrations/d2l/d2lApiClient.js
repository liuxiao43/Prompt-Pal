// d2lApiClient.js — real Brightspace REST client (loaded as a classic script).
// Exposed globally as `D2LApiClient`.
//
// Brightspace REST surface this client touches (subject to your D2L version):
//   /d2l/api/lp/<v>/users/whoami
//   /d2l/api/lp/<v>/enrollments/myenrollments/
//   /d2l/api/le/<v>/<orgUnitId>/content/toc
//   /d2l/api/le/<v>/<orgUnitId>/dropbox/folders/
//   /d2l/api/le/<v>/<orgUnitId>/calendar/events/
//
// IMPORTANT:
// - Calls require a Bearer access token from a Brightspace-registered OAuth app.
// - We never store a client secret — browser extensions are PUBLIC clients.
// - Use D2LAuth.startD2LOAuth(...) to obtain the token first.

const D2L_API_SETTINGS_KEY = "pua_d2l_api_settings";
const D2L_API_TOKEN_KEY    = "pua_d2l_oauth";

class D2LApiClient {
  constructor({ baseUrl, accessToken, apiVersion } = {}) {
    if (!baseUrl) throw new Error("baseUrl is required");
    if (!accessToken) throw new Error("accessToken is required");
    this.baseUrl = String(baseUrl).replace(/\/$/, "");
    this.accessToken = accessToken;
    this.apiVersion = apiVersion || "1.46";
  }

  /** Build a client from Settings + stored token, or null if not configured. */
  static async fromStoredSettings() {
    const settings = await D2LApiClient.loadSettings();
    const token = await D2LApiClient.loadToken();
    if (!settings.baseUrl || !token || !token.accessToken) return null;
    return new D2LApiClient({
      baseUrl: settings.baseUrl,
      accessToken: token.accessToken,
      apiVersion: settings.apiVersion || "1.46",
    });
  }

  static loadSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([D2L_API_SETTINGS_KEY], (data) => {
        resolve(data[D2L_API_SETTINGS_KEY] || {
          baseUrl: "",
          apiVersion: "1.46",
          clientId: "",
          redirectUri: "",
          scopes: ["core:*:*"],
          authUrl: "",
        });
      });
    });
  }
  static saveSettings(settings) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [D2L_API_SETTINGS_KEY]: settings }, resolve);
    });
  }
  static loadToken() {
    return new Promise((resolve) => {
      chrome.storage.local.get([D2L_API_TOKEN_KEY], (data) =>
        resolve(data[D2L_API_TOKEN_KEY] || null)
      );
    });
  }
  static clearToken() {
    return new Promise((resolve) => {
      chrome.storage.local.remove([D2L_API_TOKEN_KEY], resolve);
    });
  }

  async request(path) {
    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: "application/json",
      },
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`D2L API error ${response.status}: ${body.slice(0, 200) || response.statusText}`);
    }
    return response.json();
  }

  // ===== Endpoints =====
  whoami()                       { return this.request(`/d2l/api/lp/${this.apiVersion}/users/whoami`); }
  getEnrolledCourses()           { return this.request(`/d2l/api/lp/${this.apiVersion}/enrollments/myenrollments/`); }
  getContent(orgUnitId)          { return this.request(`/d2l/api/le/${this.apiVersion}/${orgUnitId}/content/toc`); }
  getDropboxFolders(orgUnitId)   { return this.request(`/d2l/api/le/${this.apiVersion}/${orgUnitId}/dropbox/folders/`); }
  getCalendarEvents(orgUnitId)   { return this.request(`/d2l/api/le/${this.apiVersion}/${orgUnitId}/calendar/events/`); }
}

// expose as global for non-module scripts
if (typeof window !== "undefined") window.D2LApiClient = D2LApiClient;
