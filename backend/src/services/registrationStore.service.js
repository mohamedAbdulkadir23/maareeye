const TTL_MS = 3 * 60 * 1000;
const ATTEMPTS_MAX = 5;

const pending = new Map();

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function put(email, data) {
  pending.set(email, { ...data, attempts: 0, expiresAt: Date.now() + TTL_MS });
}

function get(email) {
  const row = pending.get(email);
  if (!row) return null;
  if (Date.now() > row.expiresAt) { pending.delete(email); return null; }
  return row;
}

function bumpAttempts(email) {
  const row = pending.get(email);
  if (!row) return null;
  row.attempts += 1;
  if (row.attempts >= ATTEMPTS_MAX) pending.delete(email);
  return row;
}

function remove(email) { pending.delete(email); }

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of pending) if (now > v.expiresAt) pending.delete(k);
}, 60 * 1000).unref();

module.exports = { put, get, bumpAttempts, remove, generateCode, TTL_MS, ATTEMPTS_MAX };
