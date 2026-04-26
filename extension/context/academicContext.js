// academicContext.js — central API for working with imported academic
// context. Shares storage with d2lStorage.js and utils/storage.js so
// D2L scrapes, manual entries, and future API syncs all live together.

const AcademicContext = {
  list:   loadAcademicContexts,
  add:    saveAcademicContext,
  update: updateAcademicContext,
  remove: deleteAcademicContext,
  get:    getAcademicContext,
  clear:  clearAllAcademicContexts,

  /** Convenience: fetch + sort by due date (soonest first). */
  async listSortedByDue() {
    const list = await loadAcademicContexts();
    return sortByDueDate(list);
  },
};

/**
 * Build a structured, assignment-aware prompt string.
 * Used by the prompt generator whenever a user has selected an
 * academic context (D2L OR manual OR syllabus-derived).
 *
 * @param {string} originalPrompt - the student's typed request
 * @param {object|null} context   - normalized academic context, or null
 * @param {object} [options]      - { tone, format }
 * @returns {string}
 */
function buildPromptWithAcademicContext(originalPrompt, context, options = {}) {
  if (!context) return originalPrompt || "";

  const due =
    (context.dueDate && typeof formatDueDate === "function" && formatDueDate(context.dueDate)) ||
    context.dueDateText ||
    context.dueDate ||
    "No due date provided";

  const courseLine = [
    context.courseName,
    context.courseCode ? `(${context.courseCode})` : "",
  ].filter(Boolean).join(" ").trim() || "Not provided";

  return `Act as a university-level academic tutor whose job is to help the student LEARN, not to produce a submission-ready answer.

School: ${context.school || "Not provided"}
Course: ${courseLine}
Assignment: ${context.title || "Not provided"}
Due date: ${due}
Points possible: ${context.pointsPossible || "Not provided"}
Submission type: ${context.submissionType || "Not provided"}

Assignment instructions:
${context.instructions || "No instructions provided."}

Rubric or grading priorities:
${context.rubric || "No rubric provided."}

Student request:
${originalPrompt || ""}

Output requirements:
- Follow the assignment instructions exactly and never violate any rubric criterion.
- Prioritize the rubric or grading requirements.
- Do not invent requirements that are not listed.
- Match the selected tone: ${options.tone || "natural academic"}.
- Use the selected format: ${options.format || "clear, well-structured response"}.
- Ask clarifying questions only if absolutely necessary.

Academic integrity & learning mode (REQUIRED):
- Do NOT write a finished, submission-ready answer the student can copy and turn in (no full essays, complete code solutions, finished discussion posts, completed worksheets, or quiz answers).
- Teach the underlying concepts, break the work into steps, ask Socratic guiding questions, and use small worked examples on ANALOGOUS problems — not the exact assignment.
- Respect the syllabus, rubric, and any stated academic-integrity or AI-use policies. If a policy restricts AI help, collaboration, or outside sources for this task, refuse those parts and explain which policy applies.
- Never fabricate citations, data, or sources.
- If the student asks for the direct answer, redirect with a hint, the next step, or a guiding question.
- End with a short "Your next step" section telling the student exactly what to try on their own.`;
}
