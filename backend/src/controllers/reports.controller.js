const { query } = require('../config/db');
const { mapRows } = require('../utils/rowMap');

/* ----------------------------- summary ------------------------------- */
async function summary(req, res) {
  const p_uid = req.user.id;
  const today = new Date().toISOString().slice(0, 10);

  const totals = await query(
    `SELECT
       (SELECT NVL(SUM(amount), 0) FROM budgets  WHERE user_id = :p_uid) AS total_budgeted,
       (SELECT NVL(SUM(amount), 0) FROM expenses WHERE user_id = :p_uid) AS total_spent,
       (SELECT COUNT(*)            FROM budget_alerts WHERE user_id = :p_uid) AS total_alerts,
       (SELECT NVL(SUM(amount), 0) FROM expenses WHERE user_id = :p_uid AND expense_date = TO_DATE(:today, 'YYYY-MM-DD')) AS today_spent,
       (SELECT NVL(SUM(amount), 0) FROM expenses WHERE user_id = :p_uid AND expense_date >= TRUNC(SYSDATE, 'IW')) AS week_spent,
       (SELECT NVL(SUM(amount), 0) FROM expenses WHERE user_id = :p_uid AND expense_date >= TRUNC(SYSDATE, 'MM')) AS month_spent,
       (SELECT COUNT(*)            FROM expenses WHERE user_id = :p_uid) AS total_expenses_count
       FROM dual`,
    { p_uid, today },
  );
  const row = totals.rows[0];
  const totalBudgeted = Number(row.TOTAL_BUDGETED);
  const totalSpent = Number(row.TOTAL_SPENT);
  res.json({
    totalBudgeted,
    totalSpent,
    remaining: +(totalBudgeted - totalSpent).toFixed(2),
    totalAlerts: Number(row.TOTAL_ALERTS),
    todaySpent: Number(row.TODAY_SPENT),
    weekSpent: Number(row.WEEK_SPENT),
    monthSpent: Number(row.MONTH_SPENT),
    totalExpensesCount: Number(row.TOTAL_EXPENSES_COUNT),
  });
}

/* -------------------------- by category ------------------------------ */
async function byCategory(req, res) {
  const r = await query(
    `SELECT c.id        AS category_id,
            c.name      AS category_name,
            c.color     AS category_color,
            c.icon      AS category_icon,
            NVL(SUM(e.amount), 0) AS total,
            COUNT(e.id)           AS count
       FROM categories c
       LEFT JOIN expenses e ON e.category_id = c.id AND e.user_id = c.user_id
      WHERE c.user_id = :p_uid
      GROUP BY c.id, c.name, c.color, c.icon
      ORDER BY total DESC`,
    { p_uid: req.user.id },
  );
  res.json({ rows: mapRows(r.rows) });
}

/* -------------------------- by budget type --------------------------- */
async function byBudgetType(req, res) {
  const r = await query(
    `SELECT bt.code, bt.name AS type_name,
            NVL(SUM(e.amount), 0) AS total,
            COUNT(e.id) AS count
       FROM budget_types bt
       LEFT JOIN budgets b  ON b.budget_type_id = bt.id AND b.user_id = :p_uid
       LEFT JOIN expenses e ON e.budget_id = b.id      AND e.user_id = :p_uid
      GROUP BY bt.code, bt.name, bt.days_span
      ORDER BY bt.days_span`,
    { p_uid: req.user.id },
  );
  res.json({ rows: mapRows(r.rows) });
}

/* ----------------------- daily / weekly / monthly -------------------- */
async function daily(req, res) {
  const r = await query(
    `SELECT TO_CHAR(expense_date, 'YYYY-MM-DD') AS day,
            SUM(amount) AS total,
            COUNT(*)    AS count
       FROM expenses
      WHERE user_id = :p_uid AND expense_date >= TRUNC(SYSDATE) - 30
      GROUP BY TO_CHAR(expense_date, 'YYYY-MM-DD')
      ORDER BY day`,
    { p_uid: req.user.id },
  );
  res.json({ rows: mapRows(r.rows) });
}

async function weekly(req, res) {
  const r = await query(
    `SELECT TO_CHAR(TRUNC(expense_date, 'IW'), 'YYYY-MM-DD') AS week_start,
            SUM(amount) AS total,
            COUNT(*)    AS count
       FROM expenses
      WHERE user_id = :p_uid AND expense_date >= ADD_MONTHS(TRUNC(SYSDATE), -3)
      GROUP BY TRUNC(expense_date, 'IW')
      ORDER BY week_start`,
    { p_uid: req.user.id },
  );
  res.json({ rows: mapRows(r.rows) });
}

async function monthly(req, res) {
  const r = await query(
    `SELECT TO_CHAR(TRUNC(expense_date, 'MM'), 'YYYY-MM') AS month,
            SUM(amount) AS total,
            COUNT(*)    AS count
       FROM expenses
      WHERE user_id = :p_uid AND expense_date >= ADD_MONTHS(TRUNC(SYSDATE), -12)
      GROUP BY TRUNC(expense_date, 'MM')
      ORDER BY month`,
    { p_uid: req.user.id },
  );
  res.json({ rows: mapRows(r.rows) });
}

/* -------------------------- budget vs actual ------------------------- */
async function budgetVsActual(req, res) {
  const r = await query(
    `SELECT b.id, b.name, b.amount,
            bt.name AS type_name,
            NVL((SELECT SUM(e.amount) FROM expenses e WHERE e.budget_id = b.id), 0) AS spent,
            TO_CHAR(b.start_date, 'YYYY-MM-DD') AS start_date,
            TO_CHAR(b.end_date,   'YYYY-MM-DD') AS end_date
       FROM budgets b
       JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE b.user_id = :p_uid
      ORDER BY b.start_date DESC`,
    { p_uid: req.user.id },
  );
  const rows = mapRows(r.rows).map(x => ({
    ...x,
    amount: Number(x.amount),
    spent: Number(x.spent),
    remaining: +(Number(x.amount) - Number(x.spent)).toFixed(2),
    exceeded: Number(x.spent) > Number(x.amount),
  }));
  res.json({ rows });
}

/* ---------------------------- exceeded ------------------------------- */
async function exceeded(req, res) {
  const r = await query(
    `SELECT a.id, a.budget_id, a.exceeded_by, a.message, a.created_at,
            b.name AS budget_name, bt.name AS type_name,
            a.budget_amount, a.spent_amount
       FROM budget_alerts a
       JOIN budgets b      ON b.id = a.budget_id
       JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE a.user_id = :p_uid
      ORDER BY a.created_at DESC`,
    { p_uid: req.user.id },
  );
  res.json({ rows: mapRows(r.rows) });
}

module.exports = {
  summary, byCategory, byBudgetType, daily, weekly, monthly, budgetVsActual, exceeded,
};
