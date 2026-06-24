const pool = require('../db/pool');
const { hashPassword, comparePassword, signToken } = require('../utils/auth');
const { AppError } = require('../utils/errors');

async function register({ email, password, name }) {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length > 0) {
    throw new AppError('Email already registered', 409);
  }

  const passwordHash = await hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3)
     RETURNING id, email, name, created_at`,
    [email.toLowerCase(), passwordHash, name]
  );

  const user = result.rows[0];
  const token = signToken({ id: user.id, email: user.email });
  return { user, token };
}

async function login({ email, password }) {
  const result = await pool.query(
    'SELECT id, email, name, password_hash, created_at FROM users WHERE email = $1',
    [email.toLowerCase()]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = result.rows[0];
  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  delete user.password_hash;
  const token = signToken({ id: user.id, email: user.email });
  return { user, token };
}

async function getProfile(userId) {
  const result = await pool.query(
    'SELECT id, email, name, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (result.rows.length === 0) {
    throw new AppError('User not found', 404);
  }
  return result.rows[0];
}

module.exports = { register, login, getProfile };
