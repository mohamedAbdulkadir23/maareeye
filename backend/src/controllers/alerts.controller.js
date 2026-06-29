const { query } = require('../config/db');
const { mapRows } = require('../utils/rowMap');

async function list(req, res) {
  const r = await query(
    `SELECT a.id, a.user_id, a.budget_id, a.expense_id,
            a.budget_amount, a.spent_amount, a.exceeded_by,
            a.message, a.created_at,
            b.name AS budget_name, bt.name AS type_name
       FROM budget_alerts a
       JOIN budgets b ON b.id = a.budget_id
       JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE a.user_id = :p_uid
      ORDER BY a.created_at DESC, a.id DESC`,
    { p_uid: req.user.id },
  );
  res.json({ alerts: mapRows(r.rows) });
}

module.exports = { list };
