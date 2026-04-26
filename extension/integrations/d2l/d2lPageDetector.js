// d2lPageDetector.js — figure out whether the current page is D2L and
// what kind of D2L page it is, using URL patterns + a few DOM hints.
//
// Returns: { isD2L, pageType, confidence }
//   pageType: "course" | "assignment" | "discussion" | "quiz"
//             | "content" | "calendar" | "syllabus" | "unknown"
//   confidence: "high" | "medium" | "low"

const D2L_HOST_HINTS = ["d2l.arizona.edu", "/d2l/", ".brightspace.com"];

function isD2LUrl(urlOrHost) {
  if (!urlOrHost) return false;
  const s = String(urlOrHost).toLowerCase();
  return D2L_HOST_HINTS.some((h) => s.includes(h));
}

function detectD2LPageType(url, doc) {
  const result = { isD2L: false, pageType: "unknown", confidence: "low" };
  if (!isD2LUrl(url)) return result;
  result.isD2L = true;

  const u = String(url).toLowerCase();

  // URL-pattern detection (high confidence)
  if (u.includes("/le/content/")) {
    result.pageType = "content";
    result.confidence = "high";
  } else if (u.includes("/dropbox/") || u.includes("/lms/dropbox/")) {
    result.pageType = "assignment";
    result.confidence = "high";
  } else if (u.includes("/discussions/")) {
    result.pageType = "discussion";
    result.confidence = "high";
  } else if (u.includes("/quizzing/") || u.includes("/quizzes/")) {
    result.pageType = "quiz";
    result.confidence = "high";
  } else if (u.includes("/calendar/")) {
    result.pageType = "calendar";
    result.confidence = "high";
  } else if (u.includes("/home/")) {
    result.pageType = "course";
    result.confidence = "medium";
  }

  // DOM-hint refinement
  if (doc && result.pageType === "unknown") {
    const text = (doc.body && doc.body.innerText) || "";
    const lower = text.toLowerCase().slice(0, 4000);
    if (lower.includes("syllabus")) {
      result.pageType = "syllabus";
      result.confidence = "low";
    } else if (lower.includes("submit assignment") || lower.includes("dropbox")) {
      result.pageType = "assignment";
      result.confidence = "medium";
    } else if (lower.includes("discussion")) {
      result.pageType = "discussion";
      result.confidence = "medium";
    } else if (lower.includes("quiz")) {
      result.pageType = "quiz";
      result.confidence = "medium";
    }
  }

  return result;
}
