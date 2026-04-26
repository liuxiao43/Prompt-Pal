// d2lAdapter.js — public surface that combines detector + parser + builder.
// The Level-2 API methods now delegate to D2LApiClient + D2LAuth (real,
// but they require the user to register a Brightspace OAuth app first).

const D2LAdapter = {
  /** Detect what kind of D2L page we're on. */
  detect(url, doc) {
    return detectD2LPageType(
      url || (typeof location !== "undefined" ? location.href : ""),
      doc || (typeof document !== "undefined" ? document : null)
    );
  },

  /**
   * Page-extraction MVP. Returns a strict success/failure shape:
   *   success → { success: true,  assignment, pageType, debug }
   *   fail    → { success: false, error, assignment, pageType, debug }
   *
   * Validation rule: an import is valid only when at least 2 of the 8
   * key fields are populated. Otherwise NOTHING is saved and the UI
   * shows the real error.
   */
  extractFromCurrentPage() {
    const det = D2LAdapter.detect();
    const debug = {
      url: location.href,
      isD2L: det.isD2L,
      pageType: det.pageType,
      confidence: det.confidence,
    };

    if (!det.isD2L) {
      return {
        success: false,
        error: "This page does not look like a D2L Brightspace page.",
        assignment: null,
        pageType: det.pageType,
        debug,
      };
    }

    const parsed = parseD2LPage(det.pageType);
    debug.extractionScore = parsed.extractionScore;
    debug.keyFields = parsed.keyFields;
    debug.missing = parsed.missing;

    // Build a normalized academic-context object using the unified storage helper
    const assignment = (typeof normalizeAcademicContext === "function")
      ? normalizeAcademicContext({
          source: "d2l-page",
          platform: "D2L Brightspace",
          school: "University of Arizona",
          courseName: parsed.courseName,
          courseCode: parsed.courseCode,
          itemType: parsed.itemType,
          title: parsed.title,
          dueDate: (typeof parseDueDate === "function" ? parseDueDate(parsed.dueDateText || "") : ""),
          dueDateText: parsed.dueDateText,
          instructions: parsed.instructions,
          rubric: parsed.rubric,
          pointsPossible: parsed.pointsPossible,
          submissionType: parsed.submissionType,
          sourceUrl: location.href,
          missing: parsed.missing,
        })
      : buildAcademicContextFromD2L(parsed, location.href);

    if (parsed.extractionScore < 2) {
      return {
        success: false,
        error:
          "Could not detect enough assignment details from this D2L page. " +
          "Try opening the actual assignment/discussion/quiz page, or use Manual Import.",
        assignment, // returned for diagnostic display only — caller should NOT save it
        pageType: det.pageType,
        debug,
      };
    }

    return {
      success: true,
      assignment,
      pageType: det.pageType,
      debug,
    };
  },
};

/* ============================================================
   Level 2: Official D2L Brightspace API
   ------------------------------------------------------------
   These call the real D2LApiClient (see d2lApiClient.js). They
   require:
     1. A Brightspace OAuth client registered by the institution.
     2. The user to have completed the Connect flow in Settings.
   If the API is not configured, every call throws a clear error.
   ============================================================ */

async function _requireD2LClient() {
  if (typeof D2LApiClient === "undefined") {
    throw new Error("D2L API client is not loaded.");
  }
  const client = await D2LApiClient.fromStoredSettings();
  if (!client) {
    throw new Error("D2L API not configured. Open Settings → D2L API Connection.");
  }
  return client;
}

async function fetchD2LCourses() {
  const c = await _requireD2LClient();
  return c.getEnrolledCourses();
}
async function fetchD2LAssignments(orgUnitId) {
  const c = await _requireD2LClient();
  return c.getDropboxFolders(orgUnitId);
}
async function fetchD2LDiscussions(orgUnitId) {
  const c = await _requireD2LClient();
  return c.getContent(orgUnitId);
}
async function fetchD2LQuizzes(orgUnitId) {
  const c = await _requireD2LClient();
  return c.getContent(orgUnitId);
}
async function fetchD2LCalendarEvents(orgUnitId) {
  const c = await _requireD2LClient();
  return c.getCalendarEvents(orgUnitId);
}
async function fetchD2LGradeObjects(_orgUnitId) {
  throw new Error("Grade objects API not implemented yet — needs an OAuth scope grant.");
}
