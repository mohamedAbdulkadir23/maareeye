const { query } = require('../config/db');
const { HttpError } = require('../middleware/errorHandler');

/**
 * Load a budget owned by the user, with its type metadata. Throws 404 if missing.
 */
async function getOwnedBudget(userId, budgetId) {
  const r = await query(
    `SELECT b.id, b.user_id, b.budget_type_id, b.name, b.amount,
            b.start_date, b.end_date, b.notes,
            bt.code AS type_code, bt.name AS type_name
       FROM budgets b
       JOIN budget_types bt ON bt.id = b.budget_type_id
      WHERE b.id = :bid AND b.user_id = :p_uid`,
    { bid: budgetId, p_uid: userId },
  );
  if (!r.rows.length) throw new HttpError(404, 'Budget not found');
  return r.rows[0];
}

/**
 * Sum total expenses on a budget (optionally excluding one expense ID, used when editing).
 */
async function sumBudgetSpent(budgetId, excludeExpenseId = null) {
  const sql = excludeExpenseId
    ? `SELECT NVL(SUM(amount), 0) AS total FROM expenses WHERE budget_id = :bid AND id <> :eid`
    : `SELECT NVL(SUM(amount), 0) AS total FROM expenses WHERE budget_id = :bid`;
  const binds = excludeExpenseId ? { bid: budgetId, eid: excludeExpenseId } : { bid: budgetId };
  const r = await query(sql, binds);
  return Number(r.rows[0].TOTAL) || 0;
}

/**
 * Decide if a new expense (or edited expense) tips the budget over.
 * Returns { exceeded, exceededBy, totalAfter, budgetAmount }.
 */
async function checkOverflow({ budget, newAmount, excludeExpenseId = null }) {
  const existing = await sumBudgetSpent(budget.ID, excludeExpenseId);
  const totalAfter = existing + Number(newAmount);
  const budgetAmount = Number(budget.AMOUNT);
  const exceededBy = +(totalAfter - budgetAmount).toFixed(2);
  return {
    exceeded: exceededBy > 0,
    exceededBy: exceededBy > 0 ? exceededBy : 0,
    totalAfter: +totalAfter.toFixed(2),
    budgetAmount,
  };
}

/**
 * Insert a budget_alerts row when the budget is exceeded.
 */
async function recordAlert({ userId, budget, expenseId, totalAfter, budgetAmount, exceededBy }) {
  const message = `You exceeded your ${String(budget.TYPE_NAME).toLowerCase()} budget by ${exceededBy.toFixed(2)}`;
  await query(
    `INSERT INTO budget_alerts
       (user_id, budget_id, expense_id, budget_amount, spent_amount, exceeded_by, message)
     VALUES (:p_uid, :bid, :eid, :budgetAmount, :spent, :exceededBy, :msg)`,
    {
      p_uid: userId,
      bid: budget.ID,
      eid: expenseId,
      budgetAmount,
      spent: totalAfter,
      exceededBy,
      msg: message,
    },
  );
  return message;
}

module.exports = { getOwnedBudget, sumBudgetSpent, checkOverflow, recordAlert };
