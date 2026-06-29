# Maareeye — Personal Expense Budget Management System

A modern full-stack personal finance web app to track budgets and expenses, with overflow detection and rich reporting.

- **Frontend**: React 18 (Vite) + Bootstrap 5 + custom premium theme
- **Backend**: Node.js + Express
- **Database**: Oracle Database (via `oracledb`)
- **Auth**: JWT (Bearer tokens)

---

## Project layout

```
maareeye/
├── backend/                Node + Express API
│   ├── sql/                Oracle schema + seed
│   └── src/                Controllers, routes, services, middleware
├── frontend/               React (Vite) SPA
│   └── src/                Pages, components, layouts, context
└── README.md
```

---

## 1. Database setup (Oracle)

You need an Oracle Database (XE 21c, 19c, or Autonomous works fine).

```bash
# Connect with sqlplus / SQL Developer / sqlcl as your maareeye user, then:
@backend/sql/schema.sql
@backend/sql/seed.sql
```

The schema creates tables: `users`, `categories`, `budget_types`, `budgets`, `expenses`, `budget_alerts` — with primary keys, foreign keys, check constraints, and unique constraints. `seed.sql` inserts the three required `budget_types` (Daily, Weekly, Monthly) plus a sample user and a few demo rows.

---

## 2. Backend setup

```bash
cd backend
cp .env.example .env       # then edit credentials
npm install
npm run dev                # nodemon, http://localhost:4000
```

Required env vars (see `.env.example`):

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default 4000) |
| `DB_USER` | Oracle username |
| `DB_PASSWORD` | Oracle password |
| `DB_CONNECT_STRING` | e.g. `localhost:1521/XEPDB1` |
| `JWT_SECRET` | Token signing secret |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `CORS_ORIGIN` | Frontend origin, e.g. `http://localhost:5173` |

> **Oracle client**: `oracledb` v6+ runs in Thin mode by default — no Instant Client needed. If you must use Thick mode, set `ORACLE_CLIENT_LIB_DIR` in `.env`.

---

## 3. Frontend setup

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

The frontend reads `VITE_API_URL` (default `http://localhost:4000/api`).

---

## 4. Demo login

The seed file creates one user:

- email: `demo@maareeye.app`
- password: `Demo@1234`

---

## 5. API overview

All `/api/*` routes except `/auth/*` require a `Authorization: Bearer <token>` header.

| Module | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Users | `PUT /users/me`, `PUT /users/me/password` |
| Categories | `GET/POST /categories`, `PUT/DELETE /categories/:id` |
| Budget types | `GET /budget-types` |
| Budgets | `GET/POST /budgets`, `PUT/DELETE /budgets/:id`, `GET /budgets/:id/usage` |
| Expenses | `GET/POST /expenses`, `PUT/DELETE /expenses/:id` |
| Alerts | `GET /alerts` |
| Reports | `GET /reports/summary`, `/reports/by-category`, `/reports/by-budget-type`, `/reports/daily`, `/reports/weekly`, `/reports/monthly`, `/reports/budget-vs-actual`, `/reports/exceeded` |

---

## 6. Budget overflow logic

When you create or update an expense, the API:

1. Loads the target budget.
2. Sums every existing expense for that budget (excluding the current row when editing).
3. Adds the new expense amount.
4. If the sum exceeds the budget amount, it **still saves** the expense, then inserts a row in `budget_alerts` with the exceeded amount, and returns a payload containing the warning so the UI can flash a toast like *"You exceeded your weekly budget by $5"*.

---

## 7. Production build

```bash
cd frontend && npm run build       # outputs to frontend/dist
cd ../backend && npm start         # serves the API
```

You can host the API and SPA separately, or have the API serve `dist/` (small adapter not included by default to keep concerns separated).

---

## License

MIT — for personal use and learning.
