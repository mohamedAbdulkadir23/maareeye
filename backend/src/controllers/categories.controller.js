const { query } = require('../config/db');
const { HttpError } = require('../middleware/errorHandler');
const { mapRows, mapRow } = require('../utils/rowMap');

async function list(req, res) {
  const r = await query(
    `SELECT id, user_id, name, icon, color, created_at
       FROM categories
      WHERE user_id = :p_uid
      ORDER BY LOWER(name)`,
    { p_uid: req.user.id },
  );
  res.json({ categories: mapRows(r.rows) });
}

async function create(req, res) {
  const { name, icon, color } = req.body;
  try {
    const r = await query(
      `INSERT INTO categories (user_id, name, icon, color)
       VALUES (:p_uid, :name, :icon, :color)
       RETURNING id INTO :id`,
      {
        p_uid: req.user.id,
        name: name.trim(),
        icon: icon || 'tag',
        color: color || '#6366F1',
        id: { type: require('oracledb').NUMBER, dir: require('oracledb').BIND_OUT },
      },
    );
    const id = r.outBinds.id[0];
    const out = await query(
      `SELECT id, user_id, name, icon, color, created_at FROM categories WHERE id = :id`,
      { id },
    );
    res.status(201).json({ category: mapRow(out.rows[0]) });
  } catch (err) {
    if (err.errorNum === 1) throw new HttpError(409, 'A category with that name already exists');
    throw err;
  }
}

async function update(req, res) {
  const id = parseInt(req.params.id, 10);
  const { name, icon, color } = req.body;
  const own = await query(
    `SELECT id FROM categories WHERE id = :id AND user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!own.rows.length) throw new HttpError(404, 'Category not found');
  await query(
    `UPDATE categories
        SET name = :name, icon = :icon, color = :color
      WHERE id = :id AND user_id = :p_uid`,
    {
      name: name.trim(),
      icon: icon || 'tag',
      color: color || '#6366F1',
      id,
      p_uid: req.user.id,
    },
  );
  const out = await query(
    `SELECT id, user_id, name, icon, color, created_at FROM categories WHERE id = :id`,
    { id },
  );
  res.json({ category: mapRow(out.rows[0]) });
}

async function remove(req, res) {
  const id = parseInt(req.params.id, 10);
  const r = await query(
    `DELETE FROM categories WHERE id = :id AND user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!r.rowsAffected) throw new HttpError(404, 'Category not found');
  res.json({ ok: true });
}

module.exports = { list, create, update, remove };
