// Pure report maths: date ranges and statistics.
const { firstOfMonth, previousMonthRange } = require('../utils/dates');

// For a selected date like 2026-10-15:
//   daily        -> 2026-10-15 .. 2026-10-15
//   monthToDate  -> 2026-10-01 .. 2026-10-15
//   monthly      -> 2026-09-01 .. 2026-09-30 (the whole previous month)
function getReportRanges(date) {
  return {
    daily: { from: date, to: date },
    monthToDate: { from: firstOfMonth(date), to: date },
    monthly: previousMonthRange(date),
  };
}

function computeStats(values) {
  if (values.length === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    // multiply first so we round on whole numbers: avg 100.25 -> 100.3
    average: Math.round((sum * 10) / values.length) / 10,
  };
}

module.exports = { getReportRanges, computeStats };
