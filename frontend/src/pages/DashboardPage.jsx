import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';

import api from '../api/client';
import PageHeader from '../components/PageHeader.jsx';
import SummaryCard from '../components/SummaryCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Money, { formatMoney } from '../components/Money.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/format.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [daily, setDaily] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [s, b, e, d] = await Promise.all([
          api.get('/reports/summary'),
          api.get('/budgets'),
          api.get('/expenses'),
          api.get('/reports/daily'),
        ]);
        if (!alive) return;
        setSummary(s.data);
        setBudgets(b.data.budgets);
        setExpenses(e.data.expenses);
        setDaily(d.data.rows);
      } catch (err) {
        if (!alive) return;
        const status = err?.response?.status;
        const url = err?.config?.url;
        const msg = err?.response?.data?.message || err?.message || 'Request failed';
        setError(`Failed to load dashboard${url ? ` (${url})` : ''}${status ? ` — ${status}` : ''}: ${msg}`);
        console.error('Dashboard load failed:', err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  if (loading) {
    return <div className="placeholder-glow"><div className="placeholder col-3 mb-2" /><div className="placeholder col-12" style={{ height: 120 }} /></div>;
  }

  if (error || !summary) {
    return (
      <>
        <PageHeader title="Overview" subtitle="A snapshot of your money this period." />
        <div className="alert-soft-danger p-3 rounded">
          <div className="fw-semibold mb-1"><i className="bi bi-exclamation-triangle me-2" />Could not load your dashboard</div>
          <div className="small">{error || 'No summary returned by the server.'}</div>
          <div className="small mt-2 text-muted-2">Check that the backend is running on <code>http://localhost:4000</code>, that you are logged in, and look at the browser console / Network tab for details.</div>
        </div>
      </>
    );
  }

  const recentExpenses = expenses.slice(0, 6);
  const overBudgets = budgets.filter(b => b.exceeded);

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle="A snapshot of your money this period."
        actions={
          <>
            <Link to="/budgets"  className="btn btn-ghost"><i className="bi bi-piggy-bank me-1" /> New budget</Link>
            <Link to="/expenses" className="btn btn-primary"><i className="bi bi-plus-lg me-1" /> Log expense</Link>
          </>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-md-6 col-xl-3">
          <SummaryCard label="Total budgeted" tone="primary" icon="bi-piggy-bank"
            value={formatMoney(summary.totalBudgeted, user?.currency)}
            sub={`${budgets.length} active budget${budgets.length === 1 ? '' : 's'}`} />
        </div>
        <div className="col-md-6 col-xl-3">
          <SummaryCard label="Total spent" tone="accent" icon="bi-receipt"
            value={formatMoney(summary.totalSpent, user?.currency)}
            sub={`${summary.totalExpensesCount} expense${summary.totalExpensesCount === 1 ? '' : 's'} logged`} />
        </div>
        <div className="col-md-6 col-xl-3">
          <SummaryCard label="Remaining" tone={summary.remaining >= 0 ? 'success' : 'danger'}
            icon={summary.remaining >= 0 ? 'bi-cash-coin' : 'bi-exclamation-triangle'}
            value={formatMoney(summary.remaining, user?.currency)}
            sub={summary.remaining >= 0 ? 'across all budgets' : 'over your plans'} />
        </div>
        <div className="col-md-6 col-xl-3">
          <SummaryCard label="Alerts" tone={summary.totalAlerts > 0 ? 'warning' : 'primary'} icon="bi-bell"
            value={summary.totalAlerts}
            sub={summary.totalAlerts > 0 ? 'overflow events' : 'all clear'} />
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <SummaryCard label="Today" tone="primary" icon="bi-calendar-day"
            value={formatMoney(summary.todaySpent, user?.currency)} />
        </div>
        <div className="col-md-4">
          <SummaryCard label="This week" tone="primary" icon="bi-calendar-week"
            value={formatMoney(summary.weekSpent, user?.currency)} />
        </div>
        <div className="col-md-4">
          <SummaryCard label="This month" tone="primary" icon="bi-calendar3"
            value={formatMoney(summary.monthSpent, user?.currency)} />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card-premium p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <div className="section-eyebrow">Last 30 days</div>
                <h5 className="mt-1 mb-0">Daily spending</h5>
              </div>
            </div>
            {daily.length === 0 ? (
              <EmptyState icon="bi-graph-up" title="No data yet"
                message="Log a few expenses to see your daily trend here." />
            ) : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={daily}>
                    <defs>
                      <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"  stopColor="#6366F1" stopOpacity={0.45}/>
                        <stop offset="100%" stopColor="#6366F1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF1F8" vertical={false} />
                    <XAxis dataKey="day" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ borderRadius: 12, border: '1px solid #E5E9F2', boxShadow: '0 8px 24px rgba(15,23,42,.08)' }}
                      formatter={(v) => formatMoney(v, user?.currency)}
                    />
                    <Area type="monotone" dataKey="total" stroke="#6366F1" strokeWidth={2.5} fill="url(#g1)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-premium p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <div className="section-eyebrow">Budgets</div>
                <h5 className="mt-1 mb-0">Usage</h5>
              </div>
              <Link to="/budgets" className="small text-decoration-none">View all <i className="bi bi-arrow-right" /></Link>
            </div>
            {budgets.length === 0 ? (
              <EmptyState icon="bi-piggy-bank" title="No budgets yet"
                action={<Link to="/budgets" className="btn btn-primary btn-sm">Create your first</Link>} />
            ) : (
              <div className="d-flex flex-column gap-3">
                {budgets.slice(0, 4).map(b => {
                  const pct = b.amount > 0 ? Math.min(100, (b.spent / b.amount) * 100) : 0;
                  return (
                    <div key={b.id}>
                      <div className="d-flex justify-content-between mb-1">
                        <div>
                          <div className="fw-semibold">{b.name}</div>
                          <div className="small text-muted-2">{b.typeName} &middot; {formatDate(b.startDate)} - {formatDate(b.endDate)}</div>
                        </div>
                        <div className="text-end">
                          <div className="fw-semibold"><Money value={b.spent} /></div>
                          <div className="small text-muted-2">/ <Money value={b.amount} /></div>
                        </div>
                      </div>
                      <div className="progress">
                        <div
                          className={`progress-bar ${b.exceeded ? 'exceeded' : pct > 80 ? 'warn' : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-lg-7">
          <div className="card-premium p-0">
            <div className="d-flex justify-content-between align-items-center p-4 pb-3">
              <div>
                <div className="section-eyebrow">Recent</div>
                <h5 className="mt-1 mb-0">Expenses</h5>
              </div>
              <Link to="/expenses" className="small text-decoration-none">View all <i className="bi bi-arrow-right" /></Link>
            </div>
            {recentExpenses.length === 0 ? (
              <EmptyState icon="bi-receipt" title="No expenses yet"
                action={<Link to="/expenses" className="btn btn-primary btn-sm">Log expense</Link>} />
            ) : (
              <div className="table-responsive">
                <table className="table mb-0">
                  <thead><tr><th>Date</th><th>Category</th><th>Budget</th><th className="text-end">Amount</th></tr></thead>
                  <tbody>
                    {recentExpenses.map(e => (
                      <tr key={e.id}>
                        <td className="text-muted-2">{formatDate(e.expenseDate)}</td>
                        <td>
                          <span className="badge bg-primary-soft" style={{ background: `${e.categoryColor}22`, color: e.categoryColor }}>
                            {e.categoryName}
                          </span>
                        </td>
                        <td className="text-muted-2">{e.budgetName}</td>
                        <td className="text-end fw-semibold"><Money value={e.amount} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-premium p-4 h-100">
            <div className="section-eyebrow">Watchlist</div>
            <h5 className="mt-1 mb-3">Over-budget alerts</h5>
            {overBudgets.length === 0 ? (
              <div className="alert-soft-warning p-3 rounded">
                <i className="bi bi-check2-circle me-2" />
                You're under budget across the board. Nice work.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {overBudgets.map(b => (
                  <div key={b.id} className="alert-soft-danger p-3 rounded d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold">{b.name}</div>
                      <div className="small">Over by <Money value={b.spent - b.amount} /></div>
                    </div>
                    <Link to="/alerts" className="btn btn-sm btn-ghost">View</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
