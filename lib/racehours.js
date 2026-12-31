// The hours of race day that the weather block shows, read from a race's schedule.
// Returns { from, to, starts }: whole hours on a 24-hour clock. "starts" is filled only
// when the schedule is for the season shown, so last year's start time is never marked.
const hour = (t) => {
  const m = /^(\d{1,2}):(\d{2})\s*([AP])M$/i.exec(t || "");
  return m ? (Number(m[1]) % 12) + (m[3].toUpperCase() === "P" ? 12 : 0) : null;
};

export function raceHours(schedule, current) {
  const rows = (schedule || []).map(([t, what]) => [hour(t), what]).filter(([h]) => h !== null);
  let from = 8, to = 14;
  if (rows.length) {
    const hs = rows.map(([h]) => h);
    from = Math.min(...hs);
    to = Math.max(...hs);
    if (to - from < 4) { from = Math.max(6, from - 2); to = from + 6; }
    if (to - from > 7) to = from + 7;
  }
  const starts = current ? [...new Set(rows.filter(([, w]) => /\bstart\b|^race\b/i.test(w)).map(([h]) => h))] : [];
  return { from, to, starts };
}
