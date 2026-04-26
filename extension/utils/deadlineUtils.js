// deadlineUtils.js — parse human-readable D2L dates and rank urgency.

/**
 * Try to turn a D2L due date string ("Due Apr 28, 2026 11:59 PM") into ISO.
 * Falls back to "" if we can't be confident.
 */
function parseDueDate(text) {
  if (!text) return "";
  const cleaned = String(text)
    .replace(/^Due[: ]*/i, "")
    .replace(/^Available until[: ]*/i, "")
    .replace(/Ends[: ]*/i, "")
    .trim();

  // Try direct Date parsing first (covers "Apr 28, 2026 11:59 PM")
  const direct = new Date(cleaned);
  if (!isNaN(direct.getTime())) return direct.toISOString();

  // Try a relaxed regex: Mon DD, YYYY [HH:MM AM/PM]
  const m = cleaned.match(
    /([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})\s*(AM|PM)?)?/i
  );
  if (m) {
    const [, mon, day, year, hh, mm, ampm] = m;
    const isoLike = `${mon} ${day}, ${year}${hh ? ` ${hh}:${mm} ${ampm || ""}` : ""}`;
    const d = new Date(isoLike);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  return "";
}

function getDaysUntilDue(isoDate) {
  if (!isoDate) return null;
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  const ms = d.getTime() - now.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

function getUrgencyLabel(isoDate) {
  if (!isoDate) return { label: "No Due Date Found", level: "none" };
  const days = getDaysUntilDue(isoDate);
  if (days === null) return { label: "No Due Date Found", level: "none" };
  if (days < 0)  return { label: "Past Due", level: "past" };
  if (days === 0) return { label: "Due Today", level: "today" };
  if (days === 1) return { label: "Due Tomorrow", level: "tomorrow" };
  if (days <= 7)  return { label: "Due This Week", level: "week" };
  return { label: "Upcoming", level: "upcoming" };
}

function sortByDueDate(list) {
  return [...list].sort((a, b) => {
    const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
    const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
    return da - db;
  });
}

function formatDueDate(isoDate) {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}
