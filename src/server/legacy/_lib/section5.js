// =========================================================================
// WIGGLE ROOM: UK DEFAMATION ACT 2013 / SECTION 5 TIMETABLE & COMPLIANCE
// Computes statutory 48-hour working-hours timetable excluding weekends
// =========================================================================

export function calculateSection5Deadline(receivedAtDate = new Date()) {
  let cur = new Date(receivedAtDate.getTime());
  let addedWorkingHours = 0;

  while (addedWorkingHours < 48) {
    cur.setTime(cur.getTime() + 60 * 60 * 1000); // add 1 hour
    const day = cur.getUTCDay();
    // 0 = Sunday, 6 = Saturday
    if (day !== 0 && day !== 6) {
      addedWorkingHours++;
    }
  }

  const now = new Date();
  const msRemaining = cur.getTime() - now.getTime();
  const hoursRemaining = Math.max(0, Math.round(msRemaining / (1000 * 60 * 60)));

  return {
    deadline: cur,
    deadlineIso: cur.toISOString(),
    deadlineFormatted: cur.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }),
    hoursRemaining,
    isExpired: msRemaining <= 0,
  };
}

export function generateComplaintReference() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `REF-S5-${dateStr}-${rand}`;
}
