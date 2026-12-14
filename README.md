# Sweety – Blood Glucose Tracker

Sweety is a small web app where a person with diabetes records up to **four blood glucose readings a day**
(morning fasting, after breakfast, after lunch, after dinner) and looks at **daily, month-to-date and monthly reports**.

**Stack:** Node.js + Express API · PostgreSQL · React (Vite)

## Features

- Sign up and log in (passwords hashed with bcrypt, login via JWT). Every user sees only their own readings.
- Add, view, edit and delete readings (date, time slot, value in mg/dl).
- Clear validation messages in the UI:

  | Rule | Message |
  | --- | --- |
  | Value required | Please enter a glucose value. |
  | Whole number from 40 to 600 | Value must be between 40 and 600 mg/dl. |
  | One reading per slot per day | You already have an After lunch reading for this date. |
  | Maximum 4 readings per day | You can add only 4 readings per day. |
  | Date not in the future | Date cannot be in the future. |

- Reports with highest, lowest, average (1 decimal) and number of readings, plus a friendly empty state:

  | Report | Range (selected date 15 Oct 2026) |
  | --- | --- |
  | Daily | 15 Oct 2026 (also lists each reading with its slot) |
  | Month to date | 1 Oct – 15 Oct 2026 |
  | Monthly | 1 Sep – 30 Sep 2026 (the whole previous month) |

- Bonus items included: **pagination** on `GET /api/readings` and a **docker-compose.yml** for PostgreSQL.

## Project structure

```
sweety/
├── docker-compose.yml        PostgreSQL for local development
├── server/                   Express API
│   ├── .env.example
│   ├── src/
│   │   ├── routes/           auth, readings, reports (HTTP layer)
│   │   ├── services/         validation + report maths (pure functions, unit tested)
│   │   ├── db/               schema.sql, migrate.js, seed.js, pool
│   │   ├── middleware/       JWT auth, error handler
│   │   └── utils/            date helpers, slot list
│   └── test/                 unit tests + API integration tests
└── client/                   React app (Vite)
    ├── .env.example
    └── src/                  pages/, components/, api.js
```

## Getting started

### Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer (or Docker, see below)

### 1. Database

Easiest way, with Docker:

```bash
docker compose up -d
```

This starts PostgreSQL with user `sweety`, password `sweety` and database `sweety`.

Without Docker, create a database yourself (for example `createdb sweety`) and put its address in `DATABASE_URL`
in the next step.

### 2. Server

```bash
cd server
npm install
cp .env.example .env      # then edit JWT_SECRET (see the comment inside the file)
npm run migrate           # creates the tables
npm run seed              # optional: demo user + sample readings
npm run dev               # API on http://localhost:4000
```

Demo login created by the seed script: **demo@sweety.app** / **Demo@1234**.
The seed script covers the whole previous month and the current month up to today, so all three reports show data.
It can be run again at any time; it resets the demo user's readings.

### 3. Client

```bash
cd client
npm install
npm run dev               # app on http://localhost:5173
```

In development Vite forwards `/api` requests to the server, so no extra configuration is needed.

### Tests

```bash
cd server
npm test
```

- **Unit tests** (validation rules, date ranges, average rounding) need no database and always run.
- **API integration tests** (`test/api.test.js`) are skipped unless `TEST_DATABASE_URL` is set. They **empty the
  `users` and `readings` tables** of that database, so use a separate one:

  ```bash
  createdb sweety_test
  TEST_DATABASE_URL=postgres://sweety:sweety@localhost:5432/sweety_test npm test
  ```

### Environment variables

Listed in `server/.env.example` and `client/.env.example`.

| Variable | Where | Purpose |
| --- | --- | --- |
| `PORT` | server | API port (default 4000) |
| `DATABASE_URL` | server | PostgreSQL connection string |
| `JWT_SECRET` | server | Secret used to sign login tokens (required) |
| `JWT_EXPIRES_IN` | server | Token lifetime (default 7d) |
| `APP_TIMEZONE` | server | Time zone that decides what "today" is (default Asia/Kolkata) |
| `CLIENT_ORIGIN` | server | Allowed origin for CORS |
| `TEST_DATABASE_URL` | server | Database for the API tests (optional) |
| `VITE_API_URL` | client | API address if it is not proxied (optional) |
| `VITE_PROXY_TARGET` | client | Where Vite forwards `/api` in development (optional) |

## API summary

All routes except register and login need `Authorization: Bearer <token>`.

| Method and path | Description |
| --- | --- |
| `POST /api/auth/register` | `{ name, email, password }` → `{ token, user }` |
| `POST /api/auth/login` | `{ email, password }` → `{ token, user }` |
| `GET /api/readings?page=1&limit=20&date=YYYY-MM-DD` | Paginated list, newest first. `date` is optional |
| `POST /api/readings` | `{ date, slot, value }` |
| `PUT /api/readings/:id` | Same body as POST |
| `DELETE /api/readings/:id` | Returns 204 |
| `GET /api/reports/daily?date=` | Report for the date, including each reading |
| `GET /api/reports/month-to-date?date=` | 1st of the month up to the date |
| `GET /api/reports/monthly?date=` | The whole month before the date's month |

Slots are `morning`, `after_breakfast`, `after_lunch`, `after_dinner`. For reports, `date` defaults to today.
Errors look like `{ "error": "first message", "errors": { "value": "message", ... } }`.

## Screenshots

Add your screenshots or a link to the 2–3 minute screen recording here before submitting.

## Notes

### Assumptions

- **"Today" and the time zone.** The future-date check uses `APP_TIMEZONE` (default Asia/Kolkata) so that a user in
  India at 1 a.m. is not told today's date is "in the future". Dates are handled as plain `YYYY-MM-DD` strings
  everywhere, never as local `Date` objects, so they cannot shift by a day.
- **The monthly report is the month before the selected date's month** (as in the brief's example). Selecting a date
  in January gives December of the previous year.
- **Reports for a date in the future** are allowed and simply show the empty state.
- **Order of the day rules:** when a day already has 4 readings, the "only 4 readings per day" message is shown
  before the "already have a reading for this slot" message, because it is the more useful one.
- **Editing a reading** does not clash with itself (saving the same slot again is fine), and a reading can be moved to
  another date as long as the same rules pass there.
- **"Whole number"** means digits only. `120` and `"120"` are accepted, `120.5` and `12a` are not.
- Emails are stored in lower case; passwords must be 8–72 characters (72 is bcrypt's limit).
- The brief says nothing about units other than mg/dl, so there is no mmol/L conversion.

### Design choices

- The rules that need no database (value, date, slot, daily limit, date ranges, average) are plain functions in
  `server/src/services`, so they are unit tested without a database.
- The database enforces the important rules as well: `UNIQUE (user_id, reading_date, slot)`, and `CHECK` constraints
  on the slot and the 40–600 range. With four slots, the unique rule also guarantees "max 4 per day" even if two
  requests arrive at the same moment.
- Every query that touches a reading filters by `user_id`, and a reading that belongs to someone else returns 404.

### What I would improve with more time

- Keep the login token in an `httpOnly` cookie instead of `localStorage`, add refresh tokens and rate limiting on
  login.
- Use a migration tool (for example node-pg-migrate) instead of one `schema.sql`.
- Frontend tests for the reading form, and end-to-end tests with Playwright.
- A line chart of readings over the month, plus colour hints for low and high readings agreed with a doctor.
- Cache report results (Redis) and clear the cache when a reading changes.
- The doctor role from the bonus list, and a daily reminder job for people with fewer than four readings.
- Show the total number of days with all four readings recorded.

> Sweety is a tracking tool, not medical advice. Talk to your doctor about what your readings mean.
