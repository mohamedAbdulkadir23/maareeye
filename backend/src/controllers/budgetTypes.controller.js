const { query } = require('../config/db');
const { mapRows } = require('../utils/rowMap');

async function list(_req, res) {
  const r = await query(
    `SELECT id, code, name, days_span FROM budget_types ORDER BY days_span`,
  );
  res.json({ budgetTypes: mapRows(r.rows) });
}

module.exports = { list };
