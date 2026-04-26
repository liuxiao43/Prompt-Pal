// d2lParser.js — pulls visible information from D2L pages with multiple
// fallback strategies. We only read what the logged-in student already sees.
//
// Returns a parsed object PLUS an extractionScore so the adapter can decide
// whether the import is real (≥ 2 key fields) or a no-op.

function _firstText(selectors, root) {
  const r = root || document;
  for (const sel of selectors) {
    try {
      const el = r.querySelector(sel);
      if (el) {
        const t = (el.innerText || el.textContent || "").trim();
        if (t) return t;
      }
    } catch { /* invalid selector for this page — skip */ }
  }
  return "";
}

function _firstBlockText(selectors, root, minLen) {
  const min = minLen || 20;
  const r = root || document;
  for (const sel of selectors) {
    try {
      const els = r.querySelectorAll(sel);
      for (const el of els) {
        const t = (el.innerText || el.textContent || "").trim();
        if (t && t.length >= min) return t;
      }
    } catch { /* skip */ }
  }
  return "";
}

function _firstHeading() {
  for (const tag of ["h1", "h2", "h3"]) {
    const el = document.querySelector(tag);
    const t = el ? (el.innerText || el.textContent || "").trim() : "";
    if (t) return t;
  }
  return (document.title || "").trim();
}

function _extractCourseFromBreadcrumbs() {
  const candidates = [
    ".d2l-navigation-s-product-name",
    ".d2l-breadcrumbs a",
    "[data-testid='course-title']",
    ".d2l-navigation-s-link-text",
  ];
  for (const sel of candidates) {
    const el = document.querySelector(sel);
    const t = el ? (el.innerText || el.textContent || "").trim() : "";
    if (t) return t;
  }
  // Fallback: scan title for "Course Name | …" pattern
  const title = (document.title || "").trim();
  if (title.includes(" | ")) return title.split(" | ")[0].trim();
  return "";
}

function _guessCourseCode(courseName) {
  if (!courseName) return "";
  const m = courseName.match(/\b([A-Z]{2,4})\s?(\d{2,3}[A-Z]?)\b/);
  return m ? `${m[1]} ${m[2]}` : "";
}

/**
 * Sniff a due-date string out of arbitrary visible text.
 * Looks for "Due", "Available until", "Ends" labels first.
 */
function _extractDueDateFromText(text) {
  if (!text) return "";
  const patterns = [
    /Due[:\s]+([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}(?:\s+\d{1,2}:\d{2}\s*(?:AM|PM)?)?)/i,
    /Available until[:\s]+([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}(?:\s+\d{1,2}:\d{2}\s*(?:AM|PM)?)?)/i,
    /Ends[:\s]+([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}(?:\s+\d{1,2}:\d{2}\s*(?:AM|PM)?)?)/i,
    /Due[:\s]+(\d{1,2}\/\d{1,2}\/\d{2,4}(?:\s+\d{1,2}:\d{2}\s*(?:AM|PM)?)?)/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[1].trim();
  }
  return "";
}

/** Find a "X points" / "X pts" near the title or in the page text. */
function _extractPointsFromText(text) {
  if (!text) return "";
  const m = text.match(/(\d+(?:\.\d+)?)\s*(?:points?|pts?)\b/i);
  return m ? m[1] : "";
}

/** Heuristic rubric grab: look for a "Rubric" or "Criteria" heading and grab the next block. */
function _extractRubricHeuristic() {
  const headings = document.querySelectorAll("h1, h2, h3, h4");
  for (const h of headings) {
    const txt = (h.innerText || "").trim().toLowerCase();
    if (txt === "rubric" || txt === "rubrics" || txt === "grading criteria" || txt === "criteria") {
      let next = h.nextElementSibling;
      let collected = "";
      let hops = 0;
      while (next && hops < 5) {
        const t = (next.innerText || "").trim();
        if (t) collected += (collected ? "\n" : "") + t;
        if (collected.length > 80) break;
        next = next.nextElementSibling;
        hops++;
      }
      if (collected) return collected;
    }
  }
  return "";
}

function parseD2LAssignment() {
  const titleSel        = _firstText(D2L_SELECTORS.assignmentTitle);
  const title           = titleSel || _firstHeading();
  const instructions    = _firstBlockText(D2L_SELECTORS.assignmentInstructions);
  const dueDateLabel    = _firstText(D2L_SELECTORS.assignmentDueDate);
  const points          = _firstText(D2L_SELECTORS.assignmentPoints);
  const submissionType  = _firstText(D2L_SELECTORS.assignmentSubmissionType);
  const rubricSel       = _firstBlockText(D2L_SELECTORS.assignmentRubric);
  const courseName      = _extractCourseFromBreadcrumbs();

  const bodyText        = (document.body && document.body.innerText) || "";
  const dueDateText     = dueDateLabel || _extractDueDateFromText(bodyText);
  const pointsFinal     = points || _extractPointsFromText(bodyText);
  const rubric          = rubricSel || _extractRubricHeuristic();

  return {
    itemType: "assignment",
    title, instructions, rubric,
    pointsPossible: pointsFinal,
    submissionType, dueDateText,
    courseName, courseCode: _guessCourseCode(courseName),
  };
}

function parseD2LDiscussion() {
  const title          = _firstText(D2L_SELECTORS.discussionTitle) || _firstHeading();
  const prompt         = _firstBlockText(D2L_SELECTORS.discussionPrompt);
  const courseName     = _extractCourseFromBreadcrumbs();
  return {
    itemType: "discussion",
    title, instructions: prompt,
    courseName, courseCode: _guessCourseCode(courseName),
  };
}

function parseD2LQuiz() {
  const title           = _firstText(D2L_SELECTORS.quizTitle) || _firstHeading();
  const description     = _firstBlockText(D2L_SELECTORS.quizDescription);
  const dueLabel        = _firstText(D2L_SELECTORS.quizDueDate);
  const courseName      = _extractCourseFromBreadcrumbs();
  const dueDateText     = dueLabel || _extractDueDateFromText((document.body && document.body.innerText) || "");
  return {
    itemType: "quiz",
    title, instructions: description, dueDateText,
    courseName, courseCode: _guessCourseCode(courseName),
  };
}

function parseD2LContent() {
  const title       = _firstText(D2L_SELECTORS.moduleTitle) || _firstHeading();
  const body        = _firstBlockText(D2L_SELECTORS.moduleBody);
  const courseName  = _extractCourseFromBreadcrumbs();
  return {
    itemType: "content",
    title, instructions: body,
    courseName, courseCode: _guessCourseCode(courseName),
  };
}

/**
 * Top-level entry. Returns:
 *   { itemType, title, instructions, rubric, pointsPossible,
 *     submissionType, dueDateText, courseName, courseCode,
 *     missing[], extractionScore, keyFields[] }
 */
function parseD2LPage(pageType) {
  let parsed;
  switch (pageType) {
    case "assignment":  parsed = parseD2LAssignment(); break;
    case "discussion":  parsed = parseD2LDiscussion(); break;
    case "quiz":        parsed = parseD2LQuiz(); break;
    case "content":
    case "syllabus":    parsed = parseD2LContent(); break;
    default:            parsed = parseD2LContent();
  }

  // Score: count key fields the validator cares about.
  const keys = [
    "courseName","courseCode","title","dueDateText",
    "instructions","rubric","pointsPossible","submissionType",
  ];
  const present = keys.filter((k) => !!(parsed[k] && String(parsed[k]).trim()));
  parsed.keyFields = present;
  parsed.extractionScore = present.length;

  parsed.missing = [];
  if (!parsed.title)        parsed.missing.push("title");
  if (!parsed.instructions) parsed.missing.push("instructions");
  if (!parsed.courseName)   parsed.missing.push("courseName");
  if (!parsed.dueDateText)  parsed.missing.push("dueDate");

  return parsed;
}
