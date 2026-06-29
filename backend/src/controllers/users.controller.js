const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { HttpError } = require('../middleware/errorHandler');
const { mapRow } = require('../utils/rowMap');

async function updateProfile(req, res) {
  const { fullName, currency } = req.body;
  await query(
    `UPDATE users
        SET full_name = :fullName,
            currency  = :currency
      WHERE id = :id`,
    { fullName: fullName.trim(), currency: currency || 'USD', id: req.user.id },
  );
  const r = await query(
    `SELECT id, full_name, email, currency FROM users WHERE id = :id`,
    { id: req.user.id },
  );
  res.json({ user: mapRow(r.rows[0]) });
}

async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const r = await query(
    `SELECT password_hash FROM users WHERE id = :id`,
    { id: req.user.id },
  );
  if (!r.rows.length) throw new HttpError(404, 'User not found');
  const ok = await bcrypt.compare(currentPassword, r.rows[0].PASSWORD_HASH);
  if (!ok) throw new HttpError(401, 'Current password is incorrect');
  const hash = await bcrypt.hash(newPassword, 10);
  await query(
    `UPDATE users SET password_hash = :hash WHERE id = :id`,
    { hash, id: req.user.id },
  );
  res.json({ ok: true });
}

module.exports = { updateProfile, changePassword };
