const oracledb = require('oracledb');
const { query } = require('../config/db');
const { HttpError } = require('../middleware/errorHandler');
const { mapRows, mapRow } = require('../utils/rowMap');

async function list(req, res) {
  const r = await query(
    `SELECT b.id, b.user_id, b.budget_type_id, b.name, b.amount,
            b.start_date, b.end_date, b.notes,
            bt.code AS type_code, bt.name AS type_name,
            NVL((SELECT SUM(e.amount) FROM expenses e WHERE e.budget_id = b.id), 0) AS spent
       FROM budgets b
       JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE b.user_id = :p_uid
      ORDER BY b.start_date DESC, b.id DESC`,
    { p_uid: req.user.id },
  );
  const budgets = mapRows(r.rows).map(b => ({
    ...b,
    spent: Number(b.spent),
    remaining: +(Number(b.amount) - Number(b.spent)).toFixed(2),
    exceeded: Number(b.spent) > Number(b.amount),
  }));
  res.json({ budgets });
}

async function getById(req, res) {
  const id = parseInt(req.params.id, 10);
  const r = await query(
    `SELECT b.id, b.user_id, b.budget_type_id, b.name, b.amount,
            b.start_date, b.end_date, b.notes,
            bt.code AS type_code, bt.name AS type_name,
            NVL((SELECT SUM(e.amount) FROM expenses e WHERE e.budget_id = b.id), 0) AS spent
       FROM budgets b
       JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE b.id = :id AND b.user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!r.rows.length) throw new HttpError(404, 'Budget not found');
  const row = mapRow(r.rows[0]);
  res.json({
    budget: {
      ...row,
      spent: Number(row.spent),
      remaining: +(Number(row.amount) - Number(row.spent)).toFixed(2),
      exceeded: Number(row.spent) > Number(row.amount),
    },
  });
}

async function getUsage(req, res) {
  const id = parseInt(req.params.id, 10);
  const r = await query(
    `SELECT b.id, b.amount,
            NVL((SELECT SUM(e.amount) FROM expenses e WHERE e.budget_id = b.id), 0) AS spent
       FROM budgets b
      WHERE b.id = :id AND b.user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!r.rows.length) throw new HttpError(404, 'Budget not found');
  const amount = Number(r.rows[0].AMOUNT);
  const spent = Number(r.rows[0].SPENT);
  res.json({
    amount,
    spent: +spent.toFixed(2),
    remaining: +(amount - spent).toFixed(2),
    percent: amount > 0 ? +((spent / amount) * 100).toFixed(2) : 0,
    exceeded: spent > amount,
  });
}

async function create(req, res) {
  const { budgetTypeId, name, amount, startDate, endDate, notes } = req.body;
  const r = await query(
    `INSERT INTO budgets (user_id, budget_type_id, name, amount, start_date, end_date, notes)
     VALUES (:p_uid, :btid, :name, :amount, TO_DATE(:p_start, 'YYYY-MM-DD'), TO_DATE(:p_end, 'YYYY-MM-DD'), :notes)
     RETURNING id INTO :id`,
    {
      p_uid: req.user.id,
      btid: budgetTypeId,
      name: name.trim(),
      amount,
      p_start: startDate,
      p_end: endDate,
      notes: notes || null,
      id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
    },
  );
  const id = r.outBinds.id[0];
  const out = await query(
    `SELECT b.id, b.user_id, b.budget_type_id, b.name, b.amount,
            b.start_date, b.end_date, b.notes,
            bt.code AS type_code, bt.name AS type_name
       FROM budgets b JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE b.id = :id`,
    { id },
  );
  res.status(201).json({ budget: mapRow(out.rows[0]) });
}

async function update(req, res) {
  const id = parseInt(req.params.id, 10);
  const { budgetTypeId, name, amount, startDate, endDate, notes } = req.body;
  const own = await query(
    `SELECT id FROM budgets WHERE id = :id AND user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!own.rows.length) throw new HttpError(404, 'Budget not found');
  const used = await query(
    `SELECT COUNT(*) AS cnt FROM expenses WHERE budget_id = :id`,
    { id },
  );
  if (Number(used.rows[0].CNT) > 0) {
    throw new HttpError(409, 'Budget is in use — it already has expenses, so it cannot be edited');
  }
  await query(
    `UPDATE budgets
        SET budget_type_id = :btid,
            name           = :name,
            amount         = :amount,
            start_date     = TO_DATE(:p_start, 'YYYY-MM-DD'),
            end_date       = TO_DATE(:p_end, 'YYYY-MM-DD'),
            notes          = :notes
      WHERE id = :id AND user_id = :p_uid`,
    {
      btid: budgetTypeId,
      name: name.trim(),
      amount,
      p_start: startDate,
      p_end: endDate,
      notes: notes || null,
      id,
      p_uid: req.user.id,
    },
  );
  const out = await query(
    `SELECT b.id, b.user_id, b.budget_type_id, b.name, b.amount,
            b.start_date, b.end_date, b.notes,
            bt.code AS type_code, bt.name AS type_name
       FROM budgets b JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE b.id = :id`,
    { id },
  );
  res.json({ budget: mapRow(out.rows[0]) });
}

async function remove(req, res) {
  const id = parseInt(req.params.id, 10);
  const own = await query(
    `SELECT id FROM budgets WHERE id = :id AND user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!own.rows.length) throw new HttpError(404, 'Budget not found');
  const used = await query(
    `SELECT COUNT(*) AS cnt FROM expenses WHERE budget_id = :id`,
    { id },
  );
  if (Number(used.rows[0].CNT) > 0) {
    throw new HttpError(409, 'Budget is in use — it already has expenses, so it cannot be deleted');
  }
  await query(`DELETE FROM budgets WHERE id = :id`, { id });
  res.json({ ok: true });
}

module.exports = { list, getById, getUsage, create, update, remove };
