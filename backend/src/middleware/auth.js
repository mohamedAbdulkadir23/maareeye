const jwt = require('jsonwebtoken');
const { HttpError } = require('./errorHandler');
const { query } = require('../config/db');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.full_name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Missing or invalid Authorization header'));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const r = await query(
      `SELECT id, full_name, email, currency
         FROM users
        WHERE id = :id`,
      { id: payload.sub },
    );

    if (!r.rows.length) {
      return next(new HttpError(401, 'Your session user no longer exists. Please log in again.'));
    }

    const user = r.rows[0];
    req.user = {
      id: user.ID,
      email: user.EMAIL,
      name: user.FULL_NAME,
      currency: user.CURRENCY,
    };
    next();
  } catch (err) {
    if (err instanceof HttpError) return next(err);
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new HttpError(401, 'Invalid or expired token'));
    }
    next(err);
  }
}

module.exports = { signToken, requireAuth };
