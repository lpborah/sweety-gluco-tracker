// Today's date in the user's own time zone, as YYYY-MM-DD.
export function todayLocal() {
  return new Date().toLocaleDateString('en-CA');
}

// "2026-10-15" -> "15 Oct 2026" (no time zone maths, the date is only formatted)
export function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRange(from, to) {
  return from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
}
