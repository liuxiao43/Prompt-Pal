// d2lSelectors.js — DOM selector hints for D2L Brightspace pages.
// D2L's HTML changes between schools and themes, so we keep selector
// LISTS and try them in order — the first match wins.
//
// Scoped to d2l.arizona.edu first, but the selectors are generic enough
// to work on most stock Brightspace skins.

const D2L_SELECTORS = {
  // ===== Course homepage / nav =====
  courseName: [
    "h1.d2l-page-title",
    ".d2l-navigation-s-product-name",
    "[data-testid='course-title']",
    ".d2l-navigation-s-link-text",
    "h1",
  ],

  // ===== Assignment / Dropbox page =====
  assignmentTitle: [
    "h1.d2l-page-title",
    "h1#PageTitle",
    "d2l-dropbox-submission-folder h1",
    "h1",
  ],
  assignmentInstructions: [
    "d2l-html-block",                        // newest D2L web component
    ".d2l-htmlblock",
    ".d2l-htmlblock-untrusted",
    "#instructions",
    ".d2l-page-main-padding",
  ],
  assignmentDueDate: [
    ".d2l-dates-text",
    "[data-testid='due-date']",
    ".d2l-datetime",
    ".ds_b",                                  // legacy class on dates
  ],
  assignmentPoints: [
    ".d2l-grade-result-presentational",
    "[data-testid='points-possible']",
    ".d2l-points",
  ],
  assignmentSubmissionType: [
    ".d2l-dropbox-submission-type",
    "[data-testid='submission-type']",
  ],
  assignmentRubric: [
    "d2l-rubric",
    ".d2l-rubric",
    "[data-testid='rubric']",
  ],

  // ===== Discussion page =====
  discussionTitle: [
    "h1.d2l-page-title",
    "d2l-discussions-thread-list h1",
    "h1",
  ],
  discussionPrompt: [
    "d2l-html-block",
    ".d2l-htmlblock",
    ".d2l-discussion-topic-description",
  ],

  // ===== Quiz page =====
  quizTitle: [
    "h1.d2l-page-title",
    "h1#PageTitle",
    "h1",
  ],
  quizDescription: [
    "d2l-html-block",
    ".d2l-htmlblock",
    ".d2l-quiz-description",
  ],
  quizDueDate: [
    ".d2l-dates-text",
    ".d2l-datetime",
  ],

  // ===== Content / module page =====
  moduleTitle: [
    "h1.d2l-page-title",
    ".d2l-navigation-s-product-name",
    "h1",
  ],
  moduleBody: [
    "d2l-html-block",
    ".d2l-htmlblock",
    "iframe.d2l-iframe",                     // many topics render in iframes
  ],
};
