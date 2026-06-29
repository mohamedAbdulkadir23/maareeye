import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

import api from '../api/client';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Money, { formatMoney } from '../components/Money.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/format.js';

export default function ReportsPage() {
  const { user } = useAuth();
  const [byCategory, setByCategory] = useState([]);
  const [byBudgetType, setByBudgetType] = useState([]);
  const [daily, setDaily] = useState([]);
  const [weekly, setWeekly] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [budgetVsActual, setBudgetVsActual] = useState([]);
  const [exceeded, setExceeded] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [a, b, c, d, e, f, g] = await Promise.all([
          api.get('/reports/by-category'),
          api.get('/reports/by-budget-type'),
          api.get('/reports/daily'),
          api.get('/reports/weekly'),
          api.get('/reports/monthly'),
          api.get('/reports/budget-vs-actual'),
          api.get('/reports/exceeded'),
        ]);
        setByCategory(a.data.rows);
        setByBudgetType(b.data.rows);
        setDaily(c.data.rows);
        setWeekly(d.data.rows);
        setMonthly(e.data.rows);
        setBudgetVsActual(f.data.rows);
        setExceeded(g.data.rows);
      } finally { setLoading(false); }
    })();
  }, []);

  if (loading) {
    return <div className="card-premium p-4 text-muted-2"><i className="bi bi-hourglass me-2" />Loading reports...</div>;
  }

  const fmt = (v) => formatMoney(v, user?.currency);

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Spending broken down across categories, periods, and budgets."
      />

      <div className="row g-3 mb-3">
        <div className="col-lg-6">
          <div className="card-premium p-4 h-100">
            <div className="section-eyebrow">By category</div>
            <h5 className="mt-1 mb-3">Where money goes</h5>
            {byCategory.every(r => Number(r.total) === 0) ? (
              <EmptyState icon="bi-pie-chart" title="No spend yet" />
            ) : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={byCategory.filter(r => Number(r.total) > 0)}
                      dataKey="total" nameKey="categoryName"
                      innerRadius={60} outerRadius={100} paddingAngle={2}
                    >
                      {byCategory.filter(r => Number(r.total) > 0).map((r) => (
                        <Cell key={r.categoryId} fill={r.categoryColor || '#6366F1'} />
                      ))}
                    </Pie>
                    <Tooltip formatter={fmt} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-premium p-4 h-100">
            <div className="section-eyebrow">By budget type</div>
            <h5 className="mt-1 mb-3">Daily / Weekly / Monthly</h5>
            {byBudgetType.every(r => Number(r.total) === 0) ? (
              <EmptyState icon="bi-bar-chart" title="No spend yet" />
            ) : (
              <div style={{ height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={byBudgetType}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF1F8" vertical={false} />
                    <XAxis dataKey="typeName" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                    <Tooltip formatter={fmt} />
                    <Bar dataKey="total" radius={[8, 8, 0, 0]} fill="#6366F1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card-premium p-4 mb-3">
        <div className="section-eyebrow">Trends</div>
        <h5 className="mt-1 mb-3">Daily spending (last 30 days)</h5>
        {daily.length === 0 ? (
          <EmptyState icon="bi-graph-up" title="No data" />
        ) : (
          <div style={{ height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF1F8" vertical={false} />
                <XAxis dataKey="day" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <Tooltip formatter={fmt} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]} fill="#22D3EE" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="row g-3 mb-3">
        <div className="col-lg-6">
          <div className="card-premium p-4 h-100">
            <div className="section-eyebrow">Weekly</div>
            <h5 className="mt-1 mb-3">Last 12 weeks</h5>
            {weekly.length === 0 ? (
              <EmptyState icon="bi-calendar-week" title="No data" />
            ) : (
              <div style={{ height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={weekly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF1F8" vertical={false} />
                    <XAxis dataKey="weekStart" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={fmt} />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]} fill="#10B981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card-premium p-4 h-100">
            <div className="section-eyebrow">Monthly</div>
            <h5 className="mt-1 mb-3">Last 12 months</h5>
            {monthly.length === 0 ? (
              <EmptyState icon="bi-calendar3" title="No data" />
            ) : (
              <div style={{ height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={monthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF1F8" vertical={false} />
                    <XAxis dataKey="month" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={fmt} />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]} fill="#F59E0B" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card-premium p-0 mb-3">
        <div className="p-4 pb-3">
          <div className="section-eyebrow">Budget vs actual</div>
          <h5 className="mt-1 mb-0">How each budget is tracking</h5>
        </div>
        {budgetVsActual.length === 0 ? (
          <EmptyState icon="bi-piggy-bank" title="No budgets" />
        ) : (
          <div className="table-responsive">
            <table className="table mb-0">
              <thead>
                <tr>
                  <th>Budget</th><th>Period</th><th>Range</th>
                  <th className="text-end">Budgeted</th>
                  <th className="text-end">Spent</th>
                  <th className="text-end">Remaining</th>
                  <th className="text-end">Status</th>
                </tr>
              </thead>
              <tbody>
                {budgetVsActual.map(b => (
                  <tr key={b.id}>
                    <td className="fw-semibold">{b.name}</td>
                    <td className="text-muted-2">{b.typeName}</td>
                    <td className="text-muted-2 small">{formatDate(b.startDate)} - {formatDate(b.endDate)}</td>
                    <td className="text-end"><Money value={b.amount} /></td>
                    <td className="text-end"><Money value={b.spent} /></td>
                    <td className={`text-end ${b.exceeded ? 'text-danger' : ''}`}><Money value={b.remaining} /></td>
                    <td className="text-end">
                      <span className={`badge bg-${b.exceeded ? 'danger' : 'success'}-soft`}>
                        {b.exceeded ? 'Exceeded' : 'On track'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card-premium p-0">
        <div className="p-4 pb-3">
          <div className="section-eyebrow">Exceeded</div>
          <h5 className="mt-1 mb-0">Overflow log</h5>
        </div>
        {exceeded.length === 0 ? (
          <EmptyState icon="bi-shield-check" title="No exceeded budgets" />
        ) : (
          <div className="table-responsive">
            <table className="table mb-0">
              <thead>
                <tr>
                  <th>When</th><th>Budget</th><th>Period</th>
                  <th className="text-end">Spent</th>
                  <th className="text-end">Budget</th>
                  <th className="text-end">Exceeded by</th>
                </tr>
              </thead>
              <tbody>
                {exceeded.map(r => (
                  <tr key={r.id}>
                    <td className="text-muted-2 small">{formatDate(r.createdAt)}</td>
                    <td className="fw-semibold">{r.budgetName}</td>
                    <td className="text-muted-2">{r.typeName}</td>
                    <td className="text-end"><Money value={r.spentAmount} /></td>
                    <td className="text-end"><Money value={r.budgetAmount} /></td>
                    <td className="text-end text-danger fw-semibold"><Money value={r.exceededBy} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
