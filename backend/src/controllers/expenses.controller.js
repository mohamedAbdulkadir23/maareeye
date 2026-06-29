const oracledb = require('oracledb');
const { query } = require('../config/db');
const { HttpError } = require('../middleware/errorHandler');
const { mapRows, mapRow } = require('../utils/rowMap');
const {
  getOwnedBudget,
  checkOverflow,
  recordAlert,
} = require('../services/budgetCheck.service');

async function list(req, res) {
  const { budgetId, categoryId, budgetTypeId, dateFrom, dateTo } = req.query;
  const where = ['e.user_id = :p_uid'];
  const binds = { p_uid: req.user.id };

  if (budgetId)     { where.push('e.budget_id   = :bid');  binds.bid  = parseInt(budgetId, 10); }
  if (categoryId)   { where.push('e.category_id = :cid');  binds.cid  = parseInt(categoryId, 10); }
  if (budgetTypeId) { where.push('b.budget_type_id = :bt'); binds.bt  = parseInt(budgetTypeId, 10); }
  if (dateFrom)     { where.push("e.expense_date >= TO_DATE(:dfrom, 'YYYY-MM-DD')"); binds.dfrom = dateFrom; }
  if (dateTo)       { where.push("e.expense_date <= TO_DATE(:dto,   'YYYY-MM-DD')"); binds.dto   = dateTo; }

  const r = await query(
    `SELECT e.id, e.user_id, e.budget_id, e.category_id, e.expense_date,
            e.amount, e.description, e.created_at,
            b.name AS budget_name, bt.code AS type_code, bt.name AS type_name,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM expenses e
       JOIN budgets b ON b.id = e.budget_id
       JOIN budget_types bt ON bt.id = b.budget_type_id
       JOIN categories c ON c.id = e.category_id
      WHERE ${where.join(' AND ')}
      ORDER BY e.expense_date DESC, e.id DESC`,
    binds,
  );
  res.json({ expenses: mapRows(r.rows) });
}

async function create(req, res) {
  const { budgetId, categoryId, expenseDate, amount, description } = req.body;

  // Verify category ownership
  const cat = await query(
    `SELECT id FROM categories WHERE id = :cid AND user_id = :p_uid`,
    { cid: categoryId, p_uid: req.user.id },
  );
  if (!cat.rows.length) throw new HttpError(404, 'Category not found');

  // Load owned budget (also throws 404 if not owned)
  const budget = await getOwnedBudget(req.user.id, budgetId);

  // Insert expense
  const ins = await query(
    `INSERT INTO expenses (user_id, budget_id, category_id, expense_date, amount, description)
     VALUES (:p_uid, :bid, :cid, TO_DATE(:edate, 'YYYY-MM-DD'), :amount, :p_desc)
     RETURNING id INTO :id`,
    {
      p_uid: req.user.id,
      bid: budgetId,
      cid: categoryId,
      edate: expenseDate,
      amount,
      p_desc: description || null,
      id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
    },
  );
  const expenseId = ins.outBinds.id[0];

  // Budget overflow check
  const check = await checkOverflow({ budget, newAmount: 0 }); // sumBudgetSpent already includes new row
  let warning = null;
  if (check.exceeded) {
    warning = await recordAlert({
      userId: req.user.id,
      budget,
      expenseId,
      totalAfter: check.totalAfter,
      budgetAmount: check.budgetAmount,
      exceededBy: check.exceededBy,
    });
  }

  const out = await query(
    `SELECT e.id, e.user_id, e.budget_id, e.category_id, e.expense_date,
            e.amount, e.description, e.created_at,
            b.name AS budget_name, bt.code AS type_code, bt.name AS type_name,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM expenses e
       JOIN budgets b ON b.id = e.budget_id
       JOIN budget_types bt ON bt.id = b.budget_type_id
       JOIN categories c ON c.id = e.category_id
      WHERE e.id = :id`,
    { id: expenseId },
  );

  res.status(201).json({
    expense: mapRow(out.rows[0]),
    budgetCheck: {
      exceeded: check.exceeded,
      exceededBy: check.exceededBy,
      totalAfter: check.totalAfter,
      budgetAmount: check.budgetAmount,
      message: warning,
    },
  });
}

async function update(req, res) {
  const id = parseInt(req.params.id, 10);
  const { budgetId, categoryId, expenseDate, amount, description } = req.body;

  const own = await query(
    `SELECT id FROM expenses WHERE id = :id AND user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!own.rows.length) throw new HttpError(404, 'Expense not found');

  const cat = await query(
    `SELECT id FROM categories WHERE id = :cid AND user_id = :p_uid`,
    { cid: categoryId, p_uid: req.user.id },
  );
  if (!cat.rows.length) throw new HttpError(404, 'Category not found');

  const budget = await getOwnedBudget(req.user.id, budgetId);

  await query(
    `UPDATE expenses
        SET budget_id    = :bid,
            category_id  = :cid,
            expense_date = TO_DATE(:edate, 'YYYY-MM-DD'),
            amount       = :amount,
            description  = :p_desc
      WHERE id = :id AND user_id = :p_uid`,
    {
      bid: budgetId,
      cid: categoryId,
      edate: expenseDate,
      amount,
      p_desc: description || null,
      id,
      p_uid: req.user.id,
    },
  );

  const check = await checkOverflow({ budget, newAmount: 0 });
  let warning = null;
  if (check.exceeded) {
    warning = await recordAlert({
      userId: req.user.id,
      budget,
      expenseId: id,
      totalAfter: check.totalAfter,
      budgetAmount: check.budgetAmount,
      exceededBy: check.exceededBy,
    });
  }

  const out = await query(
    `SELECT e.id, e.user_id, e.budget_id, e.category_id, e.expense_date,
            e.amount, e.description, e.created_at,
            b.name AS budget_name, bt.code AS type_code, bt.name AS type_name,
            c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM expenses e
       JOIN budgets b ON b.id = e.budget_id
       JOIN budget_types bt ON bt.id = b.budget_type_id
       JOIN categories c ON c.id = e.category_id
      WHERE e.id = :id`,
    { id },
  );

  res.json({
    expense: mapRow(out.rows[0]),
    budgetCheck: {
      exceeded: check.exceeded,
      exceededBy: check.exceededBy,
      totalAfter: check.totalAfter,
      budgetAmount: check.budgetAmount,
      message: warning,
    },
  });
}

async function remove(req, res) {
  const id = parseInt(req.params.id, 10);
  const r = await query(
    `DELETE FROM expenses WHERE id = :id AND user_id = :p_uid`,
    { id, p_uid: req.user.id },
  );
  if (!r.rowsAffected) throw new HttpError(404, 'Expense not found');
  res.json({ ok: true });
}

module.exports = { list, create, update, remove };
