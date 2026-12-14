const express = require('express');
const config = require('../config');
const { query } = require('../db');
const { HttpError } = require('../errors');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { isValidDateString, todayIn } = require('../utils/dates');
const { validateReadingInput, checkDayRules, MESSAGES } = require('../services/validation');
const { SLOT_ORDER_SQL, toReadingDto } = require('../services/readingMapper');

const router = express.Router();
router.use(requireAuth);

const COLUMNS = 'id, reading_date, slot, value';

function parsePositiveInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n >= 1 ? n : fallback;
}

// Returns null for anything that is not a valid positive 32-bit integer id.
function parseId(value) {
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= 2147483647 ? n : null;
}

const firstMessage = (errors) => Object.values(errors)[0];

function duplicateError(slot) {
  const message = MESSAGES.duplicateSlot(slot);
  return new HttpError(409, message, { slot: message });
}

// GET /api/readings?page=1&limit=20&date=2026-10-15
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = parsePositiveInt(req.query.page, 1);
    const limit = Math.min(parsePositiveInt(req.query.limit, 20), 100);

    const params = [req.user.id];
    let where = 'user_id = $1';
    if (req.query.date !== undefined) {
      if (!isValidDateString(req.query.date)) throw new HttpError(400, MESSAGES.dateInvalid);
      params.push(req.query.date);
      where += ` AND reading_date = $${params.length}`;
    }

    const totalResult = await query(`SELECT COUNT(*) AS count FROM readings WHERE ${where}`, params);
    const total = Number(totalResult.rows[0].count);

    const rows = await query(
      `SELECT ${COLUMNS} FROM readings WHERE ${where}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit]
    );

    res.json({
      data: rows.rows.map(toReadingDto),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const today = todayIn(config.timezone);
    const { errors, data } = validateReadingInput(req.body, today);
    if (!data) throw new HttpError(400, firstMessage(errors), errors);

    const existing = await query('SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2', [
      req.user.id,
      data.date,
    ]);
    const conflict = checkDayRules({ existingSlots: existing.rows.map((r) => r.slot), slot: data.slot });
    if (conflict) throw new HttpError(409, conflict.message, { [conflict.field]: conflict.message });

    try {
      const result = await query(
        `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)
         RETURNING ${COLUMNS}`,
        [req.user.id, data.date, data.slot, data.value]
      );
      res.status(201).json(toReadingDto(result.rows[0]));
    } catch (err) {
      // Two requests at the same moment: the UNIQUE constraint is our safety net.
      if (err.code === '23505') throw duplicateError(data.slot);
      throw err;
    }
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new HttpError(404, 'Reading not found.');

    const current = await query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (current.rows.length === 0) throw new HttpError(404, 'Reading not found.');

    const today = todayIn(config.timezone);
    const { errors, data } = validateReadingInput(req.body, today);
    if (!data) throw new HttpError(400, firstMessage(errors), errors);

    // Other readings on the target day (the one being edited does not count against itself).
    const others = await query(
      'SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
      [req.user.id, data.date, id]
    );
    const conflict = checkDayRules({ existingSlots: others.rows.map((r) => r.slot), slot: data.slot });
    if (conflict) throw new HttpError(409, conflict.message, { [conflict.field]: conflict.message });

    try {
      const result = await query(
        `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = now()
         WHERE id = $4 AND user_id = $5 RETURNING ${COLUMNS}`,
        [data.date, data.slot, data.value, id, req.user.id]
      );
      res.json(toReadingDto(result.rows[0]));
    } catch (err) {
      if (err.code === '23505') throw duplicateError(data.slot);
      throw err;
    }
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw new HttpError(404, 'Reading not found.');

    const result = await query('DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id', [
      id,
      req.user.id,
    ]);
    if (result.rows.length === 0) throw new HttpError(404, 'Reading not found.');
    res.status(204).end();
  })
);

module.exports = router;
