const { query } = require('../config/db');

const BUDGET_WORDS = [
  'budget', 'expense', 'spent', 'spending', 'category', 'categories', 'remaining',
  'left', 'alert', 'exceeded', 'overspent', 'daily', 'weekly', 'monthly', 'month',
  'week', 'today', 'report', 'money', 'cost', 'save', 'saving',
  'miisaaniyad', 'kharash', 'qarash', 'lacag', 'bixiyay', 'bixiyey', 'isticmaal',
  'isticmaalay', 'haray', 'hadhay', 'dhaaftay', 'dhaafay', 'qayb', 'warbixin',
  'maanta', 'todobaad', 'usbuuc', 'bil', 'keyd', 'kaydin',
];

const GREETING_WORDS = ['hi', 'hello', 'hey', 'asc', 'salaam', 'salaan', 'mahadsanid', 'thanks'];

function normalize(text) {
  return String(text || '').toLowerCase().trim();
}

function detectLanguage(message) {
  const text = normalize(message);
  const somaliSignals = ['waa', 'maxaa', 'meeqa', 'intee', 'lacag', 'kharash', 'qarash', 'haray', 'dhaaftay', 'maanta', 'bil', 'usbuuc', 'todobaad', 'iga', 'ii'];
  return somaliSignals.some((word) => text.includes(word)) ? 'so' : 'en';
}

function isBudgetQuestion(message) {
  const text = normalize(message);
  return BUDGET_WORDS.some((word) => text.includes(word)) || GREETING_WORDS.some((word) => text.includes(word));
}

function money(value, currency = 'USD') {
  const amount = Number(value || 0);
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function pickIntent(message) {
  const text = normalize(message);
  if (/(category|categories|qayb|qeyb|ugu badan|highest|top|where)/.test(text)) return 'category';
  if (/(alert|exceeded|overspent|dhaaf|dhaaftay|warning)/.test(text)) return 'alerts';
  if (/(remaining|left|haray|hadhay|status|track|budget)/.test(text)) return 'budgets';
  if (/(today|maanta)/.test(text)) return 'today';
  if (/(week|weekly|todobaad|usbuuc)/.test(text)) return 'week';
  if (/(month|monthly|bil)/.test(text)) return 'month';
  if (/(advice|recommend|tip|save|saving|talo|keyd|kaydin)/.test(text)) return 'advice';
  return 'summary';
}

async function loadBudgetContext(userId) {
  const [user, summary, categories, budgets, alerts, recent] = await Promise.all([
    query(
      `SELECT id, full_name, email, currency
         FROM users
        WHERE id = :userId`,
      { userId },
    ),
    query(
      `SELECT
         NVL((SELECT SUM(amount) FROM budgets WHERE user_id = :userId), 0) AS total_budgeted,
         NVL((SELECT SUM(amount) FROM expenses WHERE user_id = :userId), 0) AS total_spent,
         NVL((SELECT SUM(amount) FROM expenses WHERE user_id = :userId AND expense_date = TRUNC(SYSDATE)), 0) AS today_spent,
         NVL((SELECT SUM(amount) FROM expenses WHERE user_id = :userId AND expense_date >= TRUNC(SYSDATE, 'IW')), 0) AS week_spent,
         NVL((SELECT SUM(amount) FROM expenses WHERE user_id = :userId AND expense_date >= TRUNC(SYSDATE, 'MM')), 0) AS month_spent,
         (SELECT COUNT(*) FROM expenses WHERE user_id = :userId) AS expense_count,
         (SELECT COUNT(*) FROM budget_alerts WHERE user_id = :userId) AS alert_count
       FROM dual`,
      { userId },
    ),
    query(
      `SELECT c.name,
              NVL(SUM(e.amount), 0) AS total,
              COUNT(e.id) AS count
         FROM categories c
         LEFT JOIN expenses e ON e.category_id = c.id AND e.user_id = c.user_id
        WHERE c.user_id = :userId
        GROUP BY c.id, c.name
        ORDER BY total DESC, c.name`,
      { userId },
    ),
    query(
      `SELECT b.id, b.name, b.amount,
              bt.name AS type_name,
              b.start_date,
              b.end_date,
              NVL((SELECT SUM(e.amount) FROM expenses e WHERE e.budget_id = b.id), 0) AS spent
         FROM budgets b
         JOIN budget_types bt ON bt.id = b.budget_type_id
        WHERE b.user_id = :userId
        ORDER BY b.start_date DESC, b.id DESC`,
      { userId },
    ),
    query(
      `SELECT a.message, a.exceeded_by, a.created_at, b.name AS budget_name
         FROM budget_alerts a
         JOIN budgets b ON b.id = a.budget_id
        WHERE a.user_id = :userId
        ORDER BY a.created_at DESC
        FETCH FIRST 5 ROWS ONLY`,
      { userId },
    ),
    query(
      `SELECT e.amount, e.description, e.expense_date, c.name AS category_name, b.name AS budget_name
         FROM expenses e
         JOIN categories c ON c.id = e.category_id
         JOIN budgets b ON b.id = e.budget_id
        WHERE e.user_id = :userId
        ORDER BY e.expense_date DESC, e.id DESC
        FETCH FIRST 5 ROWS ONLY`,
      { userId },
    ),
  ]);

  return {
    user: user.rows[0],
    summary: summary.rows[0],
    categories: categories.rows,
    budgets: budgets.rows,
    alerts: alerts.rows,
    recent: recent.rows,
  };
}

function buildSummary(ctx, lang) {
  const c = ctx.user?.CURRENCY || 'USD';
  const s = ctx.summary;
  const remaining = Number(s.TOTAL_BUDGETED) - Number(s.TOTAL_SPENT);

  if (lang === 'so') {
    return `Guud ahaan waxaad budget-gareysay ${money(s.TOTAL_BUDGETED, c)}, waxaadna bixisay ${money(s.TOTAL_SPENT, c)}. Lacagta kuu hartay waa ${money(remaining, c)}. Bishan waxaad bixisay ${money(s.MONTH_SPENT, c)}, todobaadkan ${money(s.WEEK_SPENT, c)}, maanta ${money(s.TODAY_SPENT, c)}.`;
  }

  return `Overall, you budgeted ${money(s.TOTAL_BUDGETED, c)} and spent ${money(s.TOTAL_SPENT, c)}. Your remaining balance is ${money(remaining, c)}. This month you spent ${money(s.MONTH_SPENT, c)}, this week ${money(s.WEEK_SPENT, c)}, and today ${money(s.TODAY_SPENT, c)}.`;
}

function buildCategoryAnswer(ctx, lang) {
  const c = ctx.user?.CURRENCY || 'USD';
  const active = ctx.categories.filter((row) => Number(row.TOTAL) > 0);
  if (!active.length) {
    return lang === 'so'
      ? 'Weli category kharash leh ma jiro. Marka aad expenses geliso, waxaan kuu sheegi karaa meesha lacagta ugu badan ku baxday.'
      : 'You do not have category spending yet. Once you add expenses, I can show where most of your money is going.';
  }

  const top = active[0];
  const topThree = active.slice(0, 3).map((row) => `${row.NAME}: ${money(row.TOTAL, c)}`).join(', ');
  return lang === 'so'
    ? `Category-ga lacagta ugu badan ku baxday waa ${top.NAME}: ${money(top.TOTAL, c)}. Top categories-kaaga waa ${topThree}.`
    : `Your highest spending category is ${top.NAME}: ${money(top.TOTAL, c)}. Your top categories are ${topThree}.`;
}

function buildBudgetAnswer(ctx, lang) {
  const c = ctx.user?.CURRENCY || 'USD';
  if (!ctx.budgets.length) {
    return lang === 'so'
      ? 'Weli budget ma sameyn. Samee budget Daily, Weekly, ama Monthly ah si aan kuu falanqeeyo.'
      : 'You do not have budgets yet. Create a Daily, Weekly, or Monthly budget and I can analyze it.';
  }

  const lines = ctx.budgets.slice(0, 4).map((budget) => {
    const spent = Number(budget.SPENT);
    const amount = Number(budget.AMOUNT);
    const remaining = amount - spent;
    const status = spent > amount ? (lang === 'so' ? 'waa la dhaafay' : 'exceeded') : (lang === 'so' ? 'wuu socdaa' : 'on track');
    return `${budget.NAME} (${budget.TYPE_NAME}): ${money(spent, c)} spent, ${money(remaining, c)} remaining, ${status}`;
  });

  return lang === 'so'
    ? `Xaaladda budgets-kaaga: ${lines.join('; ')}.`
    : `Your budget status: ${lines.join('; ')}.`;
}

function buildAlertsAnswer(ctx, lang) {
  const c = ctx.user?.CURRENCY || 'USD';
  if (!ctx.alerts.length) {
    return lang === 'so'
      ? 'Ma jiro budget aad dhaaftay hadda. Budgets-kaagu waa hagaagsan yihiin.'
      : 'You have no exceeded-budget alerts right now. Your budgets are currently clean.';
  }

  const lines = ctx.alerts.map((alert) => `${alert.BUDGET_NAME}: ${money(alert.EXCEEDED_BY, c)}`).join(', ');
  return lang === 'so'
    ? `Waxaad leedahay alerts budget dhaaf ah: ${lines}.`
    : `You have exceeded-budget alerts: ${lines}.`;
}

function buildPeriodAnswer(ctx, intent, lang) {
  const c = ctx.user?.CURRENCY || 'USD';
  const s = ctx.summary;
  const key = intent === 'today' ? 'TODAY_SPENT' : intent === 'week' ? 'WEEK_SPENT' : 'MONTH_SPENT';
  const label = {
    today: lang === 'so' ? 'maanta' : 'today',
    week: lang === 'so' ? 'todobaadkan' : 'this week',
    month: lang === 'so' ? 'bishan' : 'this month',
  }[intent];

  return lang === 'so'
    ? `Kharashkaaga ${label} waa ${money(s[key], c)}.`
    : `Your spending ${label} is ${money(s[key], c)}.`;
}

function buildAdvice(ctx, lang) {
  const c = ctx.user?.CURRENCY || 'USD';
  const top = ctx.categories.find((row) => Number(row.TOTAL) > 0);
  const exceeded = ctx.budgets.filter((b) => Number(b.SPENT) > Number(b.AMOUNT));

  if (lang === 'so') {
    if (exceeded.length) {
      return `Talo: marka hore yaree kharashka budgets-ka la dhaafay sida ${exceeded[0].NAME}. Waxaad halkaas dhaaftay ${money(Number(exceeded[0].SPENT) - Number(exceeded[0].AMOUNT), c)}.`;
    }
    if (top) {
      return `Talo: category-ga ${top.NAME} ayaa ugu badan (${money(top.TOTAL, c)}). Isku day inaad halkaas 10% ka dhinto si aad u kordhiso lacagta kuu hartay.`;
    }
    return 'Talo: samee budget yar oo Daily ama Weekly ah, kadib expenses-kaaga si joogto ah u geli.';
  }

  if (exceeded.length) {
    return `Advice: start by reducing spending on exceeded budgets such as ${exceeded[0].NAME}. You are over by ${money(Number(exceeded[0].SPENT) - Number(exceeded[0].AMOUNT), c)} there.`;
  }
  if (top) {
    return `Advice: ${top.NAME} is your largest category (${money(top.TOTAL, c)}). Try reducing it by 10% to improve your remaining balance.`;
  }
  return 'Advice: create a small Daily or Weekly budget first, then keep adding expenses consistently.';
}

const llm = require('./llm.service');

async function answerBudgetQuestion({ userId, message }) {
  let lang = detectLanguage(message);

  // If heuristics don't detect this as a budget question, try an optional LLM
  if (!isBudgetQuestion(message)) {
    const interpreted = await llm.interpretMessageForIntent(message);
    if (interpreted && interpreted.intent) {
      // override language if provided
      if (interpreted.language) lang = interpreted.language === 'so' ? 'so' : 'en';
    } else {
      return {
        language: lang,
        answer: lang === 'so'
          ? 'Waxaan ka jawaabi karaa oo kaliya su’aalaha ku saabsan budget-kaaga, expenses-kaaga, categories-kaaga, reports-kaaga, iyo alerts-kaaga.'
          : 'I can only answer questions about your budgets, expenses, categories, reports, and budget alerts.',
      };
    }
  }

  const ctx = await loadBudgetContext(userId);
  // pick intent via heuristics first, then fallback to LLM interpretation when available
  let intent = pickIntent(message);
  if (!intent && typeof llm.interpretMessageForIntent === 'function') {
    const interpreted = await llm.interpretMessageForIntent(message);
    if (interpreted && interpreted.intent) intent = interpreted.intent;
  }

  let answer;

  if (intent === 'category') answer = buildCategoryAnswer(ctx, lang);
  else if (intent === 'alerts') answer = buildAlertsAnswer(ctx, lang);
  else if (intent === 'budgets') answer = buildBudgetAnswer(ctx, lang);
  else if (intent === 'today' || intent === 'week' || intent === 'month') answer = buildPeriodAnswer(ctx, intent, lang);
  else if (intent === 'advice') answer = buildAdvice(ctx, lang);
  else answer = buildSummary(ctx, lang);

  return {
    language: lang,
    intent,
    answer,
    suggestions: lang === 'so'
      ? ['Lacag intee ii hartay?', 'Category kee ugu kharash badan?', 'Budget ma dhaafay?', 'Bishan meeqa ayaan bixiyay?']
      : ['How much do I have left?', 'Which category is highest?', 'Did I exceed any budget?', 'How much did I spend this month?'],
  };
}

module.exports = { answerBudgetQuestion };
