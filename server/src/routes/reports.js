const express = require('express');
const config = require('../config');
const { query } = require('../db');
const { HttpError } = require('../errors');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { isValidDateString, todayIn } = require('../utils/dates');
const { getReportRanges, computeStats } = require('../services/reports');
const { SLOT_ORDER_SQL, toReadingDto } = require('../services/readingMapper');
const { MESSAGES } = require('../services/validation');

const router = express.Router();
router.use(requireAuth);

// The "selected date" comes from ?date=YYYY-MM-DD and defaults to today.
function selectedDate(req) {
  const date = req.query.date === undefined ? todayIn(config.timezone) : req.query.date;
  if (!isValidDateString(date)) throw new HttpError(400, MESSAGES.dateInvalid);
  return date;
}

async function buildReport(userId, range, { includeReadings = false } = {}) {
  const result = await query(
    `SELECT id, reading_date, slot, value FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date, ${SLOT_ORDER_SQL}`,
    [userId, range.from, range.to]
  );
  const report = { from: range.from, to: range.to, ...computeStats(result.rows.map((r) => r.value)) };
  if (includeReadings) report.readings = result.rows.map(toReadingDto);
  return report;
}

router.get(
  '/daily',
  asyncHandler(async (req, res) => {
    const { daily } = getReportRanges(selectedDate(req));
    res.json(await buildReport(req.user.id, daily, { includeReadings: true }));
  })
);

router.get(
  '/month-to-date',
  asyncHandler(async (req, res) => {
    const { monthToDate } = getReportRanges(selectedDate(req));
    res.json(await buildReport(req.user.id, monthToDate));
  })
);

router.get(
  '/monthly',
  asyncHandler(async (req, res) => {
    const { monthly } = getReportRanges(selectedDate(req));
    res.json(await buildReport(req.user.id, monthly));
  })
);

module.exports = router;
