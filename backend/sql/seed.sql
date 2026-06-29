-- =====================================================================
-- Maareeye seed data
-- Demo user:   demo@maareeye.app
-- Demo pass:   Demo@1234
-- The hash below is bcrypt($2b$10$) for the literal "Demo@1234".
-- =====================================================================

-- Lookup: budget types ------------------------------------------------
INSERT INTO budget_types (code, name, days_span) VALUES ('DAILY',   'Daily',   1);
INSERT INTO budget_types (code, name, days_span) VALUES ('WEEKLY',  'Weekly',  7);
INSERT INTO budget_types (code, name, days_span) VALUES ('MONTHLY', 'Monthly', 30);

-- Demo user -----------------------------------------------------------
INSERT INTO users (full_name, email, password_hash, currency)
VALUES ('Demo User', 'demo@maareeye.app',
        '$2a$10$VjlRWkoA8PsiBhLQ.cMP/.wE2hS0cSmfFmV8tvVlfd1QJq1qv6PSe',
        'USD');

-- Sample categories ---------------------------------------------------
INSERT INTO categories (user_id, name, icon, color)
SELECT id, 'Food',     'utensils',     '#10B981' FROM users WHERE email = 'demo@maareeye.app';
INSERT INTO categories (user_id, name, icon, color)
SELECT id, 'Transport','car',          '#3B82F6' FROM users WHERE email = 'demo@maareeye.app';
INSERT INTO categories (user_id, name, icon, color)
SELECT id, 'Bills',    'file-invoice', '#F59E0B' FROM users WHERE email = 'demo@maareeye.app';
INSERT INTO categories (user_id, name, icon, color)
SELECT id, 'Shopping', 'bag',          '#EC4899' FROM users WHERE email = 'demo@maareeye.app';
INSERT INTO categories (user_id, name, icon, color)
SELECT id, 'Rent',     'home',         '#8B5CF6' FROM users WHERE email = 'demo@maareeye.app';
INSERT INTO categories (user_id, name, icon, color)
SELECT id, 'Health',   'heart-pulse',  '#EF4444' FROM users WHERE email = 'demo@maareeye.app';

-- Sample budgets ------------------------------------------------------
INSERT INTO budgets (user_id, budget_type_id, name, amount, start_date, end_date, notes)
SELECT u.id, bt.id, 'Daily Cap',
       50, TRUNC(SYSDATE), TRUNC(SYSDATE), 'Quick daily spending cap'
  FROM users u, budget_types bt
 WHERE u.email = 'demo@maareeye.app' AND bt.code = 'DAILY';

INSERT INTO budgets (user_id, budget_type_id, name, amount, start_date, end_date, notes)
SELECT u.id, bt.id, 'Weekly Allowance',
       300, TRUNC(SYSDATE, 'IW'), TRUNC(SYSDATE, 'IW') + 6, 'Mon-Sun rolling'
  FROM users u, budget_types bt
 WHERE u.email = 'demo@maareeye.app' AND bt.code = 'WEEKLY';

INSERT INTO budgets (user_id, budget_type_id, name, amount, start_date, end_date, notes)
SELECT u.id, bt.id, 'Monthly Plan',
       1500, TRUNC(SYSDATE, 'MM'), LAST_DAY(SYSDATE), 'Calendar month plan'
  FROM users u, budget_types bt
 WHERE u.email = 'demo@maareeye.app' AND bt.code = 'MONTHLY';

-- Sample expenses (using monthly budget) ------------------------------
INSERT INTO expenses (user_id, budget_id, category_id, expense_date, amount, description)
SELECT u.id, b.id, c.id, TRUNC(SYSDATE) - 2, 24.50, 'Groceries'
  FROM users u
  JOIN budgets b   ON b.user_id = u.id  AND b.name = 'Monthly Plan'
  JOIN categories c ON c.user_id = u.id AND c.name = 'Food'
 WHERE u.email = 'demo@maareeye.app';

INSERT INTO expenses (user_id, budget_id, category_id, expense_date, amount, description)
SELECT u.id, b.id, c.id, TRUNC(SYSDATE) - 1, 12.00, 'Bus pass'
  FROM users u
  JOIN budgets b   ON b.user_id = u.id  AND b.name = 'Monthly Plan'
  JOIN categories c ON c.user_id = u.id AND c.name = 'Transport'
 WHERE u.email = 'demo@maareeye.app';

INSERT INTO expenses (user_id, budget_id, category_id, expense_date, amount, description)
SELECT u.id, b.id, c.id, TRUNC(SYSDATE), 65.00, 'Pharmacy'
  FROM users u
  JOIN budgets b   ON b.user_id = u.id  AND b.name = 'Monthly Plan'
  JOIN categories c ON c.user_id = u.id AND c.name = 'Health'
 WHERE u.email = 'demo@maareeye.app';

COMMIT;
