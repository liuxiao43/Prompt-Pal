// d2lContextBuilder.js — turns raw parser output into a normalized
// "academic context" object that the rest of the extension can consume.

function buildAcademicContextFromD2L(parsed, sourceUrl) {
  const dueIso = (typeof parseDueDate === "function")
    ? parseDueDate(parsed.dueDateText || "")
    : "";

  return {
    id: "ctx_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    platform: "D2L Brightspace",
    school: "University of Arizona",
    courseName: parsed.courseName || "",
    courseCode: parsed.courseCode || "",
    itemType: parsed.itemType || "assignment",
    title: parsed.title || "",
    dueDate: dueIso || "",
    dueDateText: parsed.dueDateText || "",
    instructions: parsed.instructions || "",
    rubric: parsed.rubric || "",
    pointsPossible: parsed.pointsPossible || "",
    submissionType: parsed.submissionType || "",
    sourceUrl: sourceUrl || (typeof location !== "undefined" ? location.href : ""),
    importedAt: new Date().toISOString(),
    missing: parsed.missing || [],
  };
}
