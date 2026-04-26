// d2lApiSync.js — turn API responses into normalized academic contexts
// and persist them through the unified storage layer.

const D2LApiSync = {
  /**
   * Pull enrolled courses + dropbox folders, save each as an academic context.
   * Returns { coursesScanned, assignmentsSaved, errors[] }.
   *
   * NOTE: This works ONLY when the user has completed OAuth and the
   * institution's API surface matches the assumed paths.
   */
  async syncCoursesAndAssignments() {
    const client = await D2LApiClient.fromStoredSettings();
    if (!client) {
      throw new Error("D2L API not configured. Connect in Settings first.");
    }

    const errors = [];
    let assignmentsSaved = 0;

    // 1. Enrolled courses
    let enrollments = [];
    try {
      enrollments = await client.getEnrolledCourses();
    } catch (e) {
      throw new Error("Failed to load enrollments: " + e.message);
    }

    const items = Array.isArray(enrollments) ? enrollments : (enrollments.Items || []);
    for (const en of items) {
      // Best-effort: D2L returns enrollment shapes that vary across versions.
      const orgUnit = en.OrgUnit || en.orgUnit || en;
      const orgUnitId = orgUnit.Id || orgUnit.id;
      const courseName = orgUnit.Name || orgUnit.name || "Untitled course";
      const courseCode = orgUnit.Code || orgUnit.code || "";
      if (!orgUnitId) continue;

      // 2. Dropbox folders for that course
      let folders = [];
      try {
        folders = await client.getDropboxFolders(orgUnitId);
      } catch (e) {
        errors.push(`${courseName}: ${e.message}`);
        continue;
      }

      for (const f of folders || []) {
        const ctx = {
          source: "d2l-api",
          platform: "D2L Brightspace",
          school: "University of Arizona",
          courseName,
          courseCode,
          itemType: "assignment",
          title: f.Name || f.name || "Untitled assignment",
          dueDate: f.DueDate || f.dueDate || "",
          dueDateText: f.DueDate || f.dueDate || "",
          instructions: (f.CustomInstructions && (f.CustomInstructions.Html || f.CustomInstructions.Text)) || "",
          pointsPossible:
            (f.Assessment && (f.Assessment.ScoreDenominator || f.Assessment.ScoreMaximum)) || "",
          submissionType:
            (f.SubmissionType && (f.SubmissionType.Name || f.SubmissionType.name)) || "",
          sourceUrl: `${client.baseUrl}/d2l/lms/dropbox/user/folder_submit_files.d2l?ou=${orgUnitId}&db=${f.Id || f.id || ""}`,
        };
        try {
          await saveAcademicContextUnified(ctx);
          assignmentsSaved++;
        } catch (e) {
          errors.push(`${courseName} / ${ctx.title}: ${e.message}`);
        }
      }
    }

    return { coursesScanned: items.length, assignmentsSaved, errors };
  },
};

if (typeof window !== "undefined") window.D2LApiSync = D2LApiSync;
