require('dotenv').config({ override: true });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { initPool, closePool } = require('./src/config/db');
const { checkConfigAtStartup: checkMailer } = require('./src/services/mailer.service');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

const authRoutes        = require('./src/routes/auth.routes');
const userRoutes        = require('./src/routes/users.routes');
const categoriesRoutes  = require('./src/routes/categories.routes');
const budgetTypesRoutes = require('./src/routes/budgetTypes.routes');
const budgetsRoutes     = require('./src/routes/budgets.routes');
const expensesRoutes    = require('./src/routes/expenses.routes');
const alertsRoutes      = require('./src/routes/alerts.routes');
const reportsRoutes     = require('./src/routes/reports.routes');
const assistantRoutes   = require('./src/routes/assistant.routes');

const app = express();

app.use(helmet());
app.use(cors({
  origin: (process.env.CORS_ORIGIN || '*').split(',').map(s => s.trim()),
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'maareeye-api' }));

app.use('/api/auth',         authRoutes);
app.use('/api/users',        userRoutes);
app.use('/api/categories',   categoriesRoutes);
app.use('/api/budget-types', budgetTypesRoutes);
app.use('/api/budgets',      budgetsRoutes);
app.use('/api/expenses',     expensesRoutes);
app.use('/api/alerts',       alertsRoutes);
app.use('/api/reports',      reportsRoutes);
app.use('/api/assistant',    assistantRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = parseInt(process.env.PORT, 10) || 4000;

(async () => {
  try {
    await initPool();
    checkMailer();
    app.listen(PORT, () => {
      console.log(`[maareeye] API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[maareeye] Failed to start:', err);
    process.exit(1);
  }
})();

const shutdown = async (signal) => {
  console.log(`\n[maareeye] Received ${signal}, closing gracefully...`);
  await closePool();
  process.exit(0);
};
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
