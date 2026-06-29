-- =====================================================================
-- Maareeye -- PL/SQL objects for project guideline requirements
-- Run after schema.sql and seed.sql, as the MAAREEYE Oracle user.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Report views
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_expense_details AS
SELECT e.id,
       e.user_id,
       u.full_name,
       u.email,
       e.budget_id,
       b.name AS budget_name,
       bt.code AS budget_type_code,
       bt.name AS budget_type_name,
       e.category_id,
       c.name AS category_name,
       c.color AS category_color,
       c.icon AS category_icon,
       e.expense_date,
       e.amount,
       e.description,
       e.created_at
  FROM expenses e
  JOIN users u        ON u.id = e.user_id
  JOIN budgets b      ON b.id = e.budget_id
  JOIN budget_types bt ON bt.id = b.budget_type_id
  JOIN categories c   ON c.id = e.category_id;
/

CREATE OR REPLACE VIEW vw_budget_usage AS
SELECT b.id AS budget_id,
       b.user_id,
       b.name AS budget_name,
       bt.code AS budget_type_code,
       bt.name AS budget_type_name,
       b.amount AS budget_amount,
       NVL(SUM(e.amount), 0) AS spent_amount,
       b.amount - NVL(SUM(e.amount), 0) AS remaining_amount,
       CASE
         WHEN NVL(SUM(e.amount), 0) > b.amount THEN 'EXCEEDED'
         WHEN NVL(SUM(e.amount), 0) = b.amount THEN 'USED_UP'
         ELSE 'ACTIVE'
       END AS budget_status,
       b.start_date,
       b.end_date
  FROM budgets b
  JOIN budget_types bt ON bt.id = b.budget_type_id
  LEFT JOIN expenses e ON e.budget_id = b.id
 GROUP BY b.id, b.user_id, b.name, bt.code, bt.name, b.amount, b.start_date, b.end_date;
/

CREATE OR REPLACE VIEW vw_user_summary AS
SELECT u.id AS user_id,
       u.full_name,
       u.email,
       u.currency,
       NVL((SELECT SUM(b.amount) FROM budgets b WHERE b.user_id = u.id), 0) AS total_budgeted,
       NVL((SELECT SUM(e.amount) FROM expenses e WHERE e.user_id = u.id), 0) AS total_spent,
       NVL((SELECT COUNT(*) FROM expenses e WHERE e.user_id = u.id), 0) AS expense_count,
       NVL((SELECT COUNT(*) FROM budget_alerts a WHERE a.user_id = u.id), 0) AS alert_count
  FROM users u;
/

-- ---------------------------------------------------------------------
-- Standalone functions
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_budget_spent(p_budget_id IN budgets.id%TYPE)
RETURN NUMBER
IS
  v_total NUMBER(14, 2);
BEGIN
  SELECT NVL(SUM(amount), 0)
    INTO v_total
    FROM expenses
   WHERE budget_id = p_budget_id;

  RETURN v_total;
EXCEPTION
  WHEN OTHERS THEN
    RETURN 0;
END;
/

CREATE OR REPLACE FUNCTION fn_budget_remaining(p_budget_id IN budgets.id%TYPE)
RETURN NUMBER
IS
  v_amount budgets.amount%TYPE;
BEGIN
  SELECT amount
    INTO v_amount
    FROM budgets
   WHERE id = p_budget_id;

  RETURN v_amount - fn_budget_spent(p_budget_id);
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RETURN NULL;
END;
/

CREATE OR REPLACE FUNCTION fn_budget_status(p_budget_id IN budgets.id%TYPE)
RETURN VARCHAR2
IS
  v_remaining NUMBER(14, 2);
BEGIN
  v_remaining := fn_budget_remaining(p_budget_id);

  IF v_remaining IS NULL THEN
    RETURN 'NOT_FOUND';
  ELSIF v_remaining < 0 THEN
    RETURN 'EXCEEDED';
  ELSIF v_remaining = 0 THEN
    RETURN 'USED_UP';
  ELSE
    RETURN 'ACTIVE';
  END IF;
END;
/

-- ---------------------------------------------------------------------
-- Package: procedures, functions, cursors, and exception handling
-- ---------------------------------------------------------------------
CREATE OR REPLACE PACKAGE pkg_maareeye AS
  e_not_found EXCEPTION;
  e_budget_in_use EXCEPTION;
  e_invalid_amount EXCEPTION;

  FUNCTION get_budget_spent(p_budget_id IN budgets.id%TYPE)
    RETURN NUMBER;

  FUNCTION get_budget_remaining(p_budget_id IN budgets.id%TYPE)
    RETURN NUMBER;

  FUNCTION get_user_total_spent(p_user_id IN users.id%TYPE)
    RETURN NUMBER;

  FUNCTION get_category_total(
    p_user_id     IN users.id%TYPE,
    p_category_id IN categories.id%TYPE
  ) RETURN NUMBER;

  PROCEDURE create_budget(
    p_user_id        IN budgets.user_id%TYPE,
    p_budget_type_id IN budgets.budget_type_id%TYPE,
    p_name           IN budgets.name%TYPE,
    p_amount         IN budgets.amount%TYPE,
    p_start_date     IN budgets.start_date%TYPE,
    p_end_date       IN budgets.end_date%TYPE,
    p_notes          IN budgets.notes%TYPE DEFAULT NULL,
    p_budget_id      OUT budgets.id%TYPE
  );

  PROCEDURE add_expense(
    p_user_id      IN expenses.user_id%TYPE,
    p_budget_id    IN expenses.budget_id%TYPE,
    p_category_id  IN expenses.category_id%TYPE,
    p_expense_date IN expenses.expense_date%TYPE,
    p_amount       IN expenses.amount%TYPE,
    p_description  IN expenses.description%TYPE DEFAULT NULL,
    p_expense_id   OUT expenses.id%TYPE,
    p_warning      OUT VARCHAR2
  );

  PROCEDURE delete_budget(
    p_user_id   IN budgets.user_id%TYPE,
    p_budget_id IN budgets.id%TYPE
  );

  PROCEDURE get_expenses_by_user(
    p_user_id IN users.id%TYPE,
    p_rows    OUT SYS_REFCURSOR
  );

  PROCEDURE get_budget_report(
    p_user_id IN users.id%TYPE,
    p_rows    OUT SYS_REFCURSOR
  );
END pkg_maareeye;
/

CREATE OR REPLACE PACKAGE BODY pkg_maareeye AS
  FUNCTION get_budget_spent(p_budget_id IN budgets.id%TYPE)
    RETURN NUMBER
  IS
  BEGIN
    RETURN fn_budget_spent(p_budget_id);
  END get_budget_spent;

  FUNCTION get_budget_remaining(p_budget_id IN budgets.id%TYPE)
    RETURN NUMBER
  IS
  BEGIN
    RETURN fn_budget_remaining(p_budget_id);
  END get_budget_remaining;

  FUNCTION get_user_total_spent(p_user_id IN users.id%TYPE)
    RETURN NUMBER
  IS
    v_total NUMBER(14, 2);
  BEGIN
    SELECT NVL(SUM(amount), 0)
      INTO v_total
      FROM expenses
     WHERE user_id = p_user_id;

    RETURN v_total;
  END get_user_total_spent;

  FUNCTION get_category_total(
    p_user_id     IN users.id%TYPE,
    p_category_id IN categories.id%TYPE
  ) RETURN NUMBER
  IS
    v_total NUMBER(14, 2);
  BEGIN
    SELECT NVL(SUM(amount), 0)
      INTO v_total
      FROM expenses
     WHERE user_id = p_user_id
       AND category_id = p_category_id;

    RETURN v_total;
  END get_category_total;

  PROCEDURE create_budget(
    p_user_id        IN budgets.user_id%TYPE,
    p_budget_type_id IN budgets.budget_type_id%TYPE,
    p_name           IN budgets.name%TYPE,
    p_amount         IN budgets.amount%TYPE,
    p_start_date     IN budgets.start_date%TYPE,
    p_end_date       IN budgets.end_date%TYPE,
    p_notes          IN budgets.notes%TYPE DEFAULT NULL,
    p_budget_id      OUT budgets.id%TYPE
  )
  IS
    v_exists NUMBER;
  BEGIN
    IF p_amount <= 0 THEN
      RAISE e_invalid_amount;
    END IF;

    SELECT COUNT(*)
      INTO v_exists
      FROM users
     WHERE id = p_user_id;

    IF v_exists = 0 THEN
      RAISE e_not_found;
    END IF;

    INSERT INTO budgets (user_id, budget_type_id, name, amount, start_date, end_date, notes)
    VALUES (p_user_id, p_budget_type_id, TRIM(p_name), p_amount, p_start_date, p_end_date, p_notes)
    RETURNING id INTO p_budget_id;
  EXCEPTION
    WHEN e_invalid_amount THEN
      RAISE_APPLICATION_ERROR(-20001, 'Budget amount must be greater than zero.');
    WHEN e_not_found THEN
      RAISE_APPLICATION_ERROR(-20002, 'User was not found.');
  END create_budget;

  PROCEDURE add_expense(
    p_user_id      IN expenses.user_id%TYPE,
    p_budget_id    IN expenses.budget_id%TYPE,
    p_category_id  IN expenses.category_id%TYPE,
    p_expense_date IN expenses.expense_date%TYPE,
    p_amount       IN expenses.amount%TYPE,
    p_description  IN expenses.description%TYPE DEFAULT NULL,
    p_expense_id   OUT expenses.id%TYPE,
    p_warning      OUT VARCHAR2
  )
  IS
    v_budget_amount budgets.amount%TYPE;
    v_budget_name   budgets.name%TYPE;
    v_spent_after   NUMBER(14, 2);
    v_exceeded_by   NUMBER(14, 2);
    v_count         NUMBER;
  BEGIN
    p_warning := NULL;

    IF p_amount <= 0 THEN
      RAISE e_invalid_amount;
    END IF;

    SELECT COUNT(*)
      INTO v_count
      FROM categories
     WHERE id = p_category_id
       AND user_id = p_user_id;

    IF v_count = 0 THEN
      RAISE e_not_found;
    END IF;

    SELECT amount, name
      INTO v_budget_amount, v_budget_name
      FROM budgets
     WHERE id = p_budget_id
       AND user_id = p_user_id;

    INSERT INTO expenses (user_id, budget_id, category_id, expense_date, amount, description)
    VALUES (p_user_id, p_budget_id, p_category_id, p_expense_date, p_amount, p_description)
    RETURNING id INTO p_expense_id;

    v_spent_after := get_budget_spent(p_budget_id);
    v_exceeded_by := v_spent_after - v_budget_amount;

    IF v_exceeded_by > 0 THEN
      p_warning := 'Budget "' || v_budget_name || '" exceeded by ' || TO_CHAR(v_exceeded_by, 'FM9999999990.00');

      INSERT INTO budget_alerts
        (user_id, budget_id, expense_id, budget_amount, spent_amount, exceeded_by, message)
      VALUES
        (p_user_id, p_budget_id, p_expense_id, v_budget_amount, v_spent_after, v_exceeded_by, p_warning);
    END IF;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      RAISE_APPLICATION_ERROR(-20003, 'Budget or category was not found for this user.');
    WHEN e_not_found THEN
      RAISE_APPLICATION_ERROR(-20004, 'Category was not found for this user.');
    WHEN e_invalid_amount THEN
      RAISE_APPLICATION_ERROR(-20005, 'Expense amount must be greater than zero.');
  END add_expense;

  PROCEDURE delete_budget(
    p_user_id   IN budgets.user_id%TYPE,
    p_budget_id IN budgets.id%TYPE
  )
  IS
    v_expense_count NUMBER;
  BEGIN
    SELECT COUNT(*)
      INTO v_expense_count
      FROM expenses
     WHERE budget_id = p_budget_id;

    IF v_expense_count > 0 THEN
      RAISE e_budget_in_use;
    END IF;

    DELETE FROM budgets
     WHERE id = p_budget_id
       AND user_id = p_user_id;

    IF SQL%ROWCOUNT = 0 THEN
      RAISE e_not_found;
    END IF;
  EXCEPTION
    WHEN e_budget_in_use THEN
      RAISE_APPLICATION_ERROR(-20006, 'Budget is in use and cannot be deleted.');
    WHEN e_not_found THEN
      RAISE_APPLICATION_ERROR(-20007, 'Budget was not found.');
  END delete_budget;

  PROCEDURE get_expenses_by_user(
    p_user_id IN users.id%TYPE,
    p_rows    OUT SYS_REFCURSOR
  )
  IS
  BEGIN
    OPEN p_rows FOR
      SELECT *
        FROM vw_expense_details
       WHERE user_id = p_user_id
       ORDER BY expense_date DESC, id DESC;
  END get_expenses_by_user;

  PROCEDURE get_budget_report(
    p_user_id IN users.id%TYPE,
    p_rows    OUT SYS_REFCURSOR
  )
  IS
  BEGIN
    OPEN p_rows FOR
      SELECT *
        FROM vw_budget_usage
       WHERE user_id = p_user_id
       ORDER BY start_date DESC, budget_id DESC;
  END get_budget_report;
END pkg_maareeye;
/

SHOW ERRORS PACKAGE pkg_maareeye;
SHOW ERRORS PACKAGE BODY pkg_maareeye;

COMMIT;
