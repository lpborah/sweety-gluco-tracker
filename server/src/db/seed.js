// Creates a demo user with sample readings:
//   email: demo@sweety.app   password: Demo@1234
// Readings cover the whole previous month and the current month up to today,
// so every report has something to show. Safe to run more than once.
const bcrypt = require('bcrypt');
const config = require('../config');
const { pool } = require('./index');
const { SLOT_KEYS } = require('../utils/slots');
const { todayIn, addDays, previousMonthRange } = require('../utils/dates');

const DEMO = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };

// Typical ranges per slot [min, max] (made-up demo data).
const RANGES = {
  morning: [88, 135],
  after_breakfast: [118, 200],
  after_lunch: [112, 190],
  after_dinner: [110, 185],
};

// Tiny deterministic random generator so the seed data is the same every run.
function makeRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

async function seed() {
  const today = todayIn(config.timezone);
  const start = previousMonthRange(today).from;
  const random = makeRandom(42);

  const hash = await bcrypt.hash(DEMO.password, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const user = await client.query(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [DEMO.name, DEMO.email, hash]
    );
    const userId = user.rows[0].id;
    await client.query('DELETE FROM readings WHERE user_id = $1', [userId]);

    let count = 0;
    for (let date = start; date <= today; date = addDays(date, 1)) {
      for (const slot of SLOT_KEYS) {
        if (random() < 0.2) continue; // skip ~20% so some days are incomplete
        const [min, max] = RANGES[slot];
        const value = Math.round(min + random() * (max - min));
        await client.query(
          'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
          [userId, date, slot, value]
        );
        count += 1;
      }
    }

    await client.query('COMMIT');
    console.log(`Seeded ${count} readings for ${DEMO.email} (password: ${DEMO.password}).`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
