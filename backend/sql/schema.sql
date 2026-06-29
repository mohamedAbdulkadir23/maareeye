-- =====================================================================
-- Maareeye -- Personal Expense Budget Management System
-- Oracle schema (tables + sequences + triggers + constraints + indexes)
-- Run this once against your Oracle user/schema.
-- =====================================================================

-- Drop in reverse-dependency order (ignore-if-not-exists pattern)
BEGIN EXECUTE IMMEDIATE 'DROP TABLE budget_alerts CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE expenses       CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE budgets        CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE categories     CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE budget_types   CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE users          CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_users';         EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_categories';    EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_budget_types';  EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_budgets';       EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_expenses';      EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_budget_alerts'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- =====================================================================
-- USERS
-- =====================================================================
CREATE TABLE users (
  id              NUMBER(19)        NOT NULL,
  full_name       VARCHAR2(120)     NOT NULL,
  email           VARCHAR2(160)     NOT NULL,
  password_hash   VARCHAR2(255)     NOT NULL,
  currency        VARCHAR2(8)       DEFAULT 'USD' NOT NULL,
  created_at      TIMESTAMP         DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at      TIMESTAMP         DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_users        PRIMARY KEY (id),
  CONSTRAINT uq_users_email  UNIQUE (email),
  CONSTRAINT ck_users_email  CHECK (INSTR(email, '@') > 1)
);

CREATE SEQUENCE seq_users START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

CREATE OR REPLACE TRIGGER trg_users_bi
BEFORE INSERT ON users
FOR EACH ROW
BEGIN
  IF :NEW.id IS NULL THEN :NEW.id := seq_users.NEXTVAL; END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_users_bu
BEFORE UPDATE ON users
FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

-- =====================================================================
-- BUDGET_TYPES (lookup -- Daily / Weekly / Monthly)
-- =====================================================================
CREATE TABLE budget_types (
  id          NUMBER(10)      NOT NULL,
  code        VARCHAR2(20)    NOT NULL,
  name        VARCHAR2(40)    NOT NULL,
  days_span   NUMBER(5)       NOT NULL,
  CONSTRAINT pk_budget_types       PRIMARY KEY (id),
  CONSTRAINT uq_budget_types_code  UNIQUE (code),
  CONSTRAINT ck_budget_types_span  CHECK (days_span > 0)
);

CREATE SEQUENCE seq_budget_types START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

CREATE OR REPLACE TRIGGER trg_budget_types_bi
BEFORE INSERT ON budget_types
FOR EACH ROW
BEGIN
  IF :NEW.id IS NULL THEN :NEW.id := seq_budget_types.NEXTVAL; END IF;
END;
/

-- =====================================================================
-- CATEGORIES (per-user)
-- =====================================================================
CREATE TABLE categories (
  id           NUMBER(19)      NOT NULL,
  user_id      NUMBER(19)      NOT NULL,
  name         VARCHAR2(80)    NOT NULL,
  icon         VARCHAR2(40)    DEFAULT 'tag' NOT NULL,
  color        VARCHAR2(16)    DEFAULT '#6366F1' NOT NULL,
  created_at   TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_categories            PRIMARY KEY (id),
  CONSTRAINT fk_categories_user       FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT uq_categories_user_name  UNIQUE (user_id, name)
);

CREATE SEQUENCE seq_categories START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

CREATE OR REPLACE TRIGGER trg_categories_bi
BEFORE INSERT ON categories
FOR EACH ROW
BEGIN
  IF :NEW.id IS NULL THEN :NEW.id := seq_categories.NEXTVAL; END IF;
END;
/

CREATE INDEX ix_categories_user ON categories(user_id);

-- =====================================================================
-- BUDGETS (overall, period-based, NOT category-based)
-- =====================================================================
CREATE TABLE budgets (
  id              NUMBER(19)      NOT NULL,
  user_id         NUMBER(19)      NOT NULL,
  budget_type_id  NUMBER(10)      NOT NULL,
  name            VARCHAR2(120)   NOT NULL,
  amount          NUMBER(14, 2)   NOT NULL,
  start_date      DATE            NOT NULL,
  end_date        DATE            NOT NULL,
  notes           VARCHAR2(400),
  created_at      TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at      TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_budgets             PRIMARY KEY (id),
  CONSTRAINT fk_budgets_user        FOREIGN KEY (user_id)        REFERENCES users(id)        ON DELETE CASCADE,
  CONSTRAINT fk_budgets_type        FOREIGN KEY (budget_type_id) REFERENCES budget_types(id),
  CONSTRAINT ck_budgets_amount      CHECK (amount > 0),
  CONSTRAINT ck_budgets_date_range  CHECK (end_date >= start_date)
);

CREATE SEQUENCE seq_budgets START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

CREATE OR REPLACE TRIGGER trg_budgets_bi
BEFORE INSERT ON budgets
FOR EACH ROW
BEGIN
  IF :NEW.id IS NULL THEN :NEW.id := seq_budgets.NEXTVAL; END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_budgets_bu
BEFORE UPDATE ON budgets
FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

CREATE INDEX ix_budgets_user ON budgets(user_id);
CREATE INDEX ix_budgets_type ON budgets(budget_type_id);

-- =====================================================================
-- EXPENSES
-- =====================================================================
CREATE TABLE expenses (
  id            NUMBER(19)      NOT NULL,
  user_id       NUMBER(19)      NOT NULL,
  budget_id     NUMBER(19)      NOT NULL,
  category_id   NUMBER(19)      NOT NULL,
  expense_date  DATE            NOT NULL,
  amount        NUMBER(14, 2)   NOT NULL,
  description   VARCHAR2(400),
  created_at    TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at    TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_expenses          PRIMARY KEY (id),
  CONSTRAINT fk_expenses_user     FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  CONSTRAINT fk_expenses_budget   FOREIGN KEY (budget_id)   REFERENCES budgets(id)    ON DELETE CASCADE,
  CONSTRAINT fk_expenses_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  CONSTRAINT ck_expenses_amount   CHECK (amount > 0)
);

CREATE SEQUENCE seq_expenses START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

CREATE OR REPLACE TRIGGER trg_expenses_bi
BEFORE INSERT ON expenses
FOR EACH ROW
BEGIN
  IF :NEW.id IS NULL THEN :NEW.id := seq_expenses.NEXTVAL; END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_expenses_bu
BEFORE UPDATE ON expenses
FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

CREATE INDEX ix_expenses_user      ON expenses(user_id);
CREATE INDEX ix_expenses_budget    ON expenses(budget_id);
CREATE INDEX ix_expenses_category  ON expenses(category_id);
CREATE INDEX ix_expenses_date      ON expenses(expense_date);

-- =====================================================================
-- BUDGET_ALERTS (one row each time a save pushed a budget over)
-- =====================================================================
CREATE TABLE budget_alerts (
  id             NUMBER(19)      NOT NULL,
  user_id        NUMBER(19)      NOT NULL,
  budget_id      NUMBER(19)      NOT NULL,
  expense_id     NUMBER(19),
  budget_amount  NUMBER(14, 2)   NOT NULL,
  spent_amount   NUMBER(14, 2)   NOT NULL,
  exceeded_by    NUMBER(14, 2)   NOT NULL,
  message        VARCHAR2(400)   NOT NULL,
  created_at     TIMESTAMP       DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_budget_alerts        PRIMARY KEY (id),
  CONSTRAINT fk_alerts_user          FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_alerts_budget        FOREIGN KEY (budget_id)  REFERENCES budgets(id)  ON DELETE CASCADE,
  CONSTRAINT fk_alerts_expense       FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE SET NULL,
  CONSTRAINT ck_alerts_exceeded      CHECK (exceeded_by > 0)
);

CREATE SEQUENCE seq_budget_alerts START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

CREATE OR REPLACE TRIGGER trg_alerts_bi
BEFORE INSERT ON budget_alerts
FOR EACH ROW
BEGIN
  IF :NEW.id IS NULL THEN :NEW.id := seq_budget_alerts.NEXTVAL; END IF;
END;
/

CREATE INDEX ix_alerts_user   ON budget_alerts(user_id);
CREATE INDEX ix_alerts_budget ON budget_alerts(budget_id);

COMMIT;
