// API integration tests. They need a real PostgreSQL database and are skipped
// unless TEST_DATABASE_URL is set. WARNING: they empty the users and readings
// tables of that database - never point them at data you care about.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const TEST_DB = process.env.TEST_DATABASE_URL;

describe('Sweety API', { skip: !TEST_DB && 'set TEST_DATABASE_URL to run the API tests' }, () => {
  let server;
  let baseUrl;
  let db;
  let today;

  async function api(url, { method = 'GET', token, body } = {}) {
    const res = await fetch(`${baseUrl}/api${url}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = res.status === 204 ? null : await res.json();
    return { status: res.status, body: json };
  }

  async function signUp(name, email) {
    const res = await api('/auth/register', { method: 'POST', body: { name, email, password: 'password123' } });
    return res.body.token;
  }

  before(async () => {
    process.env.DATABASE_URL = TEST_DB;
    process.env.JWT_SECRET = 'test-secret';
    process.env.APP_TIMEZONE = 'UTC';
    db = require('../src/db');
    today = require('../src/utils/dates').todayIn('UTC');
    await db.pool.query(fs.readFileSync(path.join(__dirname, '../src/db/schema.sql'), 'utf8'));
    await db.pool.query('TRUNCATE users, readings RESTART IDENTITY CASCADE');

    const app = require('../src/app');
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await db.pool.end();
  });

  it('registers, rejects a duplicate email, and logs in', async () => {
    const first = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Asha', email: 'Asha@Example.com', password: 'password123' },
    });
    assert.equal(first.status, 201);
    assert.ok(first.body.token);

    const again = await api('/auth/register', {
      method: 'POST',
      body: { name: 'Asha', email: 'asha@example.com', password: 'password123' },
    });
    assert.equal(again.status, 409);

    const wrong = await api('/auth/login', { method: 'POST', body: { email: 'asha@example.com', password: 'nope' } });
    assert.equal(wrong.status, 401);

    const ok = await api('/auth/login', {
      method: 'POST',
      body: { email: 'asha@example.com', password: 'password123' },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.name, 'Asha');
  });

  it('requires a token for readings', async () => {
    assert.equal((await api('/readings')).status, 401);
  });

  it('stores passwords hashed, not as plain text', async () => {
    const { rows } = await db.pool.query("SELECT password_hash FROM users WHERE email = 'asha@example.com'");
    assert.notEqual(rows[0].password_hash, 'password123');
    assert.match(rows[0].password_hash, /^\$2[aby]\$/);
  });

  it('enforces the reading rules with clear messages', async () => {
    const token = await signUp('Ben', 'ben@example.com');
    const post = (body) => api('/readings', { method: 'POST', token, body });

    const created = await post({ date: today, slot: 'after_lunch', value: 150 });
    assert.equal(created.status, 201);

    const dup = await post({ date: today, slot: 'after_lunch', value: 160 });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error, 'You already have an After lunch reading for this date.');

    const low = await post({ date: today, slot: 'morning', value: 39 });
    assert.equal(low.status, 400);
    assert.equal(low.body.error, 'Value must be between 40 and 600 mg/dl.');

    const missing = await post({ date: today, slot: 'morning' });
    assert.equal(missing.body.error, 'Please enter a glucose value.');

    const future = await post({ date: '2999-01-01', slot: 'morning', value: 100 });
    assert.equal(future.body.error, 'Date cannot be in the future.');

    for (const slot of ['morning', 'after_breakfast', 'after_dinner']) {
      assert.equal((await post({ date: today, slot, value: 110 })).status, 201);
    }
    const fifth = await post({ date: today, slot: 'morning', value: 110 });
    assert.equal(fifth.status, 409);
    assert.equal(fifth.body.error, 'You can add only 4 readings per day.');
  });

  it('edits and deletes a reading, and lets a slot be reused after deleting', async () => {
    const token = await signUp('Chitra', 'chitra@example.com');
    const created = await api('/readings', { method: 'POST', token, body: { date: today, slot: 'morning', value: 100 } });
    const id = created.body.id;

    const edited = await api(`/readings/${id}`, {
      method: 'PUT',
      token,
      body: { date: today, slot: 'morning', value: 111 }, // same slot: must not clash with itself
    });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.value, 111);

    assert.equal((await api(`/readings/${id}`, { method: 'DELETE', token })).status, 204);
    const again = await api('/readings', { method: 'POST', token, body: { date: today, slot: 'morning', value: 99 } });
    assert.equal(again.status, 201);
  });

  it("never shows or changes another user's readings", async () => {
    const owner = await signUp('Dev', 'dev@example.com');
    const other = await signUp('Esha', 'esha@example.com');
    const created = await api('/readings', { method: 'POST', token: owner, body: { date: today, slot: 'morning', value: 120 } });

    const list = await api('/readings', { token: other });
    assert.equal(list.body.total, 0);
    assert.equal((await api(`/readings/${created.body.id}`, { method: 'DELETE', token: other })).status, 404);
    assert.equal(
      (await api(`/readings/${created.body.id}`, { method: 'PUT', token: other, body: { date: today, slot: 'morning', value: 90 } })).status,
      404
    );
  });

  it('builds the daily report and an empty monthly report', async () => {
    const token = await signUp('Farah', 'farah@example.com');
    await api('/readings', { method: 'POST', token, body: { date: today, slot: 'morning', value: 100 } });
    await api('/readings', { method: 'POST', token, body: { date: today, slot: 'after_lunch', value: 151 } });

    const daily = await api(`/reports/daily?date=${today}`, { token });
    assert.equal(daily.status, 200);
    assert.equal(daily.body.count, 2);
    assert.equal(daily.body.highest, 151);
    assert.equal(daily.body.lowest, 100);
    assert.equal(daily.body.average, 125.5);
    assert.deepEqual(daily.body.readings.map((r) => r.slot), ['morning', 'after_lunch']);

    const monthly = await api(`/reports/monthly?date=${today}`, { token });
    assert.equal(monthly.body.count, 0);
    assert.equal(monthly.body.average, null);
  });

  it('paginates the readings list', async () => {
    const token = await signUp('Gita', 'gita@example.com');
    for (const slot of ['morning', 'after_breakfast', 'after_lunch']) {
      await api('/readings', { method: 'POST', token, body: { date: today, slot, value: 100 } });
    }
    const page = await api('/readings?page=2&limit=2', { token });
    assert.equal(page.body.total, 3);
    assert.equal(page.body.totalPages, 2);
    assert.equal(page.body.data.length, 1);
  });
});
