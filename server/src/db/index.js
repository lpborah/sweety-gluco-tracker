const { Pool, types } = require('pg');
const config = require('../config');

// Return DATE columns as plain "YYYY-MM-DD" strings (not JS Date objects),
// so a date never shifts by a day because of the server's time zone.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({ connectionString: config.databaseUrl });

const query = (text, params) => pool.query(text, params);

module.exports = { pool, query };
