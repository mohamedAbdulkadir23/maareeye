import { useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Money from '../components/Money.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { todayInput, formatDate, toDateInput } from '../utils/format.js';

const empty = {
  budgetId: '', categoryId: '',
  expenseDate: todayInput(), amount: '', description: '',
};

export default function ExpensesPage() {
  const [items, setItems] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [types, setTypes] = useState([]);

  const [filters, setFilters] = useState({
    budgetId: '', categoryId: '', budgetTypeId: '', dateFrom: '', dateTo: '',
  });

  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();

  const buildQuery = () => {
    const params = {};
    Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
    return params;
  };

  const load = async () => {
    setLoading(true);
    try {
      const [e, b, c, t] = await Promise.all([
        api.get('/expenses', { params: buildQuery() }),
        api.get('/budgets'),
        api.get('/categories'),
        api.get('/budget-types'),
      ]);
      setItems(e.data.expenses);
      setBudgets(b.data.budgets);
      setCategories(c.data.categories);
      setTypes(t.data.budgetTypes);
      return { budgets: b.data.budgets, categories: c.data.categories };
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters]);

  const total = useMemo(() => items.reduce((s, x) => s + Number(x.amount), 0), [items]);

  const openCreate = async () => {
    setEditing(null);
    setErrors({});
    // If budgets/categories haven't loaded yet (or are empty), try reloading once
    let fresh = { budgets, categories };
    if (budgets.length === 0 || categories.length === 0) {
      fresh = await load();
    }
    setForm({
      ...empty,
      budgetId: fresh.budgets?.[0]?.id || '',
      categoryId: fresh.categories?.[0]?.id || '',
    });
    setShow(true);
  };
  const openEdit = (x) => {
    setEditing(x);
    setForm({
      budgetId: x.budgetId,
      categoryId: x.categoryId,
      expenseDate: toDateInput(x.expenseDate),
      amount: x.amount,
      description: x.description || '',
    });
    setErrors({});
    setShow(true);
  };

  const onSubmit = async (e) => {
    e?.preventDefault();
    const errs = {};
    if (!form.budgetId)             errs.budgetId    = 'Pick a budget';
    if (!form.categoryId)           errs.categoryId  = 'Pick a category';
    if (!form.expenseDate)          errs.expenseDate = 'Date is required';
    if (!(parseFloat(form.amount) > 0)) errs.amount  = 'Amount must be greater than 0';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      budgetId: parseInt(form.budgetId, 10),
      categoryId: parseInt(form.categoryId, 10),
      expenseDate: form.expenseDate,
      amount: parseFloat(form.amount),
      description: form.description || null,
    };
    try {
      const { data } = editing
        ? await api.put(`/expenses/${editing.id}`, payload)
        : await api.post('/expenses', payload);

      if (data.budgetCheck?.exceeded) {
        toast.warn(data.budgetCheck.message || `You exceeded your budget by ${data.budgetCheck.exceededBy}`);
      } else {
        toast.success(editing ? 'Expense updated' : 'Expense logged');
      }
      setShow(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save expense');
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/expenses/${id}`);
      toast.success('Expense deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete expense');
    }
  };

  const clearFilters = () => setFilters({ budgetId: '', categoryId: '', budgetTypeId: '', dateFrom: '', dateTo: '' });

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle="Every dollar logged. Filter by date, category, budget, or period."
        actions={
          <button className="btn btn-primary" onClick={openCreate} disabled={loading}>
            <i className="bi bi-plus-lg me-1" /> Log expense
          </button>
        }
      />

      <div className="card-premium p-3 mb-3">
        <div className="row g-2">
          <div className="col-md-3">
            <label className="form-label small">Budget</label>
            <SearchableSelect
              value={filters.budgetId}
              onChange={(budgetId) => setFilters({ ...filters, budgetId })}
              placeholder="All budgets"
              searchPlaceholder="Search budgets..."
              options={[{ value: '', label: 'All budgets' }, ...budgets.map(b => ({ value: b.id, label: b.name }))]}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label small">Category</label>
            <SearchableSelect
              value={filters.categoryId}
              onChange={(categoryId) => setFilters({ ...filters, categoryId })}
              placeholder="All categories"
              searchPlaceholder="Search categories..."
              options={[{ value: '', label: 'All categories' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small">Period</label>
            <SearchableSelect
              value={filters.budgetTypeId}
              onChange={(budgetTypeId) => setFilters({ ...filters, budgetTypeId })}
              placeholder="All periods"
              searchPlaceholder="Search periods..."
              options={[{ value: '', label: 'All periods' }, ...types.map(t => ({ value: t.id, label: t.name }))]}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small">From</label>
            <input type="date" className="form-control" value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} />
          </div>
          <div className="col-md-2">
            <label className="form-label small">To</label>
            <input type="date" className="form-control" value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} />
          </div>
        </div>
        <div className="d-flex justify-content-between align-items-center mt-3">
          <div className="text-muted-2 small">
            Showing <strong className="text-dark">{items.length}</strong> expense{items.length === 1 ? '' : 's'},
            total <strong className="text-dark"><Money value={total} /></strong>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
            <i className="bi bi-x-circle me-1" /> Clear filters
          </button>
        </div>
      </div>

      <div className="card-premium p-0">
        {loading ? (
          <div className="p-4 text-muted-2"><i className="bi bi-hourglass me-2" />Loading...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon="bi-receipt"
            title="No expenses yet"
            message="Log your first expense to start tracking your budget."
            action={<button className="btn btn-primary" onClick={openCreate}>Log expense</button>}
          />
        ) : (
          <div className="table-responsive">
            <table className="table mb-0">
              <thead>
                <tr>
                  <th>Date</th><th>Category</th><th>Budget</th><th>Description</th>
                  <th className="text-end">Amount</th><th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(x => (
                  <tr key={x.id}>
                    <td className="text-muted-2">{formatDate(x.expenseDate)}</td>
                    <td>
                      <span className="badge" style={{ background: `${x.categoryColor}22`, color: x.categoryColor }}>
                        {x.categoryName}
                      </span>
                    </td>
                    <td>
                      <div className="fw-semibold">{x.budgetName}</div>
                      <div className="small text-muted-2">{x.typeName}</div>
                    </td>
                    <td className="text-muted-2">{x.description || <span className="opacity-50">--</span>}</td>
                    <td className="text-end fw-semibold"><Money value={x.amount} /></td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-ghost me-1" onClick={() => openEdit(x)}>
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        className="btn btn-sm btn-ghost text-danger"
                        onClick={() => setConfirm({ id: x.id })}
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        show={show}
        onClose={() => setShow(false)}
        title={editing ? 'Edit expense' : 'Log expense'}
        size="lg"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={onSubmit}>{editing ? 'Save changes' : 'Log expense'}</button>
          </>
        }
      >
        {budgets.length === 0 || categories.length === 0 ? (
          <div className="alert-soft-warning p-3 rounded">
            <i className="bi bi-info-circle me-2" />
            You need at least one budget and one category before logging an expense.
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Budget</label>
                <SearchableSelect
                  className={errors.budgetId ? 'is-invalid' : ''}
                  value={form.budgetId}
                  onChange={(budgetId) => setForm({ ...form, budgetId })}
                  placeholder="Choose budget..."
                  searchPlaceholder="Search budgets..."
                  options={[{ value: '', label: 'Choose budget...' }, ...budgets.map(b => ({ value: b.id, label: `${b.name} (${b.typeName})` }))]}
                />
                {errors.budgetId && <div className="invalid-feedback">{errors.budgetId}</div>}
              </div>
              <div className="col-md-6">
                <label className="form-label">Category</label>
                <SearchableSelect
                  className={errors.categoryId ? 'is-invalid' : ''}
                  value={form.categoryId}
                  onChange={(categoryId) => setForm({ ...form, categoryId })}
                  placeholder="Choose category..."
                  searchPlaceholder="Search categories..."
                  options={[{ value: '', label: 'Choose category...' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
                />
                {errors.categoryId && <div className="invalid-feedback">{errors.categoryId}</div>}
              </div>
              <div className="col-md-4">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className={`form-control ${errors.expenseDate ? 'is-invalid' : ''}`}
                  value={form.expenseDate}
                  onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
                />
                {errors.expenseDate && <div className="invalid-feedback">{errors.expenseDate}</div>}
              </div>
              <div className="col-md-4">
                <label className="form-label">Amount</label>
                <div className="input-group">
                  <span className="input-group-text"><i className="bi bi-currency-dollar" /></span>
                  <input
                    type="number" step="0.01" min="0.01"
                    className={`form-control ${errors.amount ? 'is-invalid' : ''}`}
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="0.00"
                  />
                  {errors.amount && <div className="invalid-feedback d-block">{errors.amount}</div>}
                </div>
              </div>
              <div className="col-12">
                <label className="form-label">Description (optional)</label>
                <input
                  className="form-control"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What was it for?"
                />
              </div>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        show={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => remove(confirm.id)}
        title="Delete expense?"
        message="This expense will be permanently removed."
        confirmLabel="Delete"
        danger
      />
    </>
  );
}
