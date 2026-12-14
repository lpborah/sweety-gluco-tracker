const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../db');
const { HttpError } = require('../errors');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toUserDto = (row) => ({ id: row.id, name: row.name, email: row.email });

function signToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

function validateRegistration(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!name) errors.name = 'Please enter your name.';
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.';

  if (!email) errors.email = 'Please enter your email.';
  else if (!EMAIL_RE.test(email) || email.length > 255) errors.email = 'Please enter a valid email address.';

  if (!password) errors.password = 'Please enter a password.';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (password.length > 72) errors.password = 'Password must be 72 characters or fewer.'; // bcrypt limit

  return { errors, data: { name, email, password } };
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { errors, data } = validateRegistration(req.body);
    if (Object.keys(errors).length > 0) {
      throw new HttpError(400, Object.values(errors)[0], errors);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    try {
      const result = await query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
        [data.name, data.email, passwordHash]
      );
      const user = result.rows[0];
      res.status(201).json({ token: signToken(user.id), user: toUserDto(user) });
    } catch (err) {
      if (err.code === '23505') {
        const message = 'An account with this email already exists.';
        throw new HttpError(409, message, { email: message });
      }
      throw err;
    }
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const input = req.body && typeof req.body === 'object' ? req.body : {};
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';
    if (!email || !password) {
      throw new HttpError(400, 'Please enter your email and password.');
    }

    const result = await query('SELECT id, name, email, password_hash FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    // Same message for "no such user" and "wrong password" so we don't reveal which emails exist.
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    if (!ok) throw new HttpError(401, 'Email or password is incorrect.');

    res.json({ token: signToken(user.id), user: toUserDto(user) });
  })
);

module.exports = router;
