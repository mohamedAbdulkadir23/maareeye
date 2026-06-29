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
  budgetTypeId: '', name: '', amount: '',
  startDate: todayInput(), endDate: todayInput(), notes: '',
};

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const [b, t] = await Promise.all([api.get('/budgets'), api.get('/budget-types')]);
      setBudgets(b.data.budgets);
      setTypes(t.data.budgetTypes);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(
    () => filterType ? budgets.filter(b => String(b.budgetTypeId) === String(filterType)) : budgets,
    [budgets, filterType],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({ ...empty, budgetTypeId: types[0]?.id || '' });
    setErrors({});
    setShow(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      budgetTypeId: b.budgetTypeId,
      name: b.name,
      amount: b.amount,
      startDate: toDateInput(b.startDate),
      endDate: toDateInput(b.endDate),
      notes: b.notes || '',
    });
    setErrors({});
    setShow(true);
  };

  const onSubmit = async (e) => {
    e?.preventDefault();
    const errs = {};
    if (!form.budgetTypeId)         errs.budgetTypeId = 'Pick a period';
    if (!form.name.trim())          errs.name = 'Name is required';
    if (!(parseFloat(form.amount) > 0)) errs.amount = 'Amount must be greater than 0';
    if (!form.startDate)            errs.startDate = 'Start date is required';
    if (!form.endDate)              errs.endDate = 'End date is required';
    if (form.startDate && form.endDate && form.endDate < form.startDate) errs.endDate = 'End date must be after start';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      ...form,
      budgetTypeId: parseInt(form.budgetTypeId, 10),
      amount: parseFloat(form.amount),
    };
    try {
      if (editing) {
        await api.put(`/budgets/${editing.id}`, payload);
        toast.success('Budget updated');
      } else {
        await api.post('/budgets', payload);
        toast.success('Budget created');
      }
      setShow(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save budget');
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/budgets/${id}`);
      toast.success('Budget deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete budget');
    }
  };

  return (
    <>
      <PageHeader
        title="Budgets"
        subtitle="Plan how much you'll spend across daily, weekly, or monthly windows."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" /> New budget
          </button>
        }
      />

      <div className="card-premium p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label small">Filter by period</label>
            <SearchableSelect
              value={filterType}
              onChange={setFilterType}
              placeholder="All periods"
              searchPlaceholder="Search periods..."
              options={[{ value: '', label: 'All periods' }, ...types.map(t => ({ value: t.id, label: t.name }))]}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card-premium p-4 text-muted-2"><i className="bi bi-hourglass me-2" />Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="card-premium">
          <EmptyState
            icon="bi-piggy-bank"
            title="No budgets"
            message="Create a budget to set a daily, weekly, or monthly cap."
            action={<button className="btn btn-primary" onClick={openCreate}>New budget</button>}
          />
        </div>
      ) : (
        <div className="row g-3">
          {filtered.map(b => {
            const pct = b.amount > 0 ? Math.min(100, (b.spent / b.amount) * 100) : 0;
            const tone = b.exceeded ? 'danger' : pct > 80 ? 'warning' : 'success';
            return (
              <div key={b.id} className="col-md-6 col-xl-4">
                <div className="card-premium p-4 h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <span className={`badge bg-${tone}-soft`}>
                      <i className={`bi ${tone === 'danger' ? 'bi-exclamation-triangle' : 'bi-check2-circle'} me-1`} />
                      {b.exceeded ? 'Exceeded' : pct > 80 ? 'Almost full' : 'On track'}
                    </span>
                    <div className="d-flex gap-1">
                      <button
                        className="btn btn-ghost btn-sm"
                        title={b.spent > 0 ? 'In use — cannot edit' : 'Edit budget'}
                        onClick={() => {
                          if (b.spent > 0) {
                            toast.error('Budget is in use — it already has expenses, so it cannot be edited');
                            return;
                          }
                          openEdit(b);
                        }}
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        className="btn btn-ghost btn-sm text-danger"
                        title={b.spent > 0 ? 'In use — cannot delete' : 'Delete budget'}
                        onClick={() => {
                          if (b.spent > 0) {
                            toast.error('Budget is in use — it already has expenses, so it cannot be deleted');
                            return;
                          }
                          setConfirm({ id: b.id, name: b.name });
                        }}
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </div>

                  <div className="text-muted-2 small">{b.typeName}</div>
                  <h5 className="mb-1">{b.name}</h5>
                  <div className="text-muted-2 small mb-3">{formatDate(b.startDate)} - {formatDate(b.endDate)}</div>

                  <div className="d-flex justify-content-between align-items-end mb-2">
                    <div>
                      <div className="text-muted-2 small">Spent</div>
                      <div className="h5 mb-0"><Money value={b.spent} /></div>
                    </div>
                    <div className="text-end">
                      <div className="text-muted-2 small">of <Money value={b.amount} /></div>
                      <div className={`small fw-semibold ${b.exceeded ? 'text-danger' : 'text-success'}`}>
                        <Money value={Math.abs(b.remaining)} /> {b.exceeded ? 'over' : 'left'}
                      </div>
                    </div>
                  </div>

                  <div className="progress mt-auto">
                    <div className={`progress-bar ${b.exceeded ? 'exceeded' : pct > 80 ? 'warn' : ''}`} style={{ width: `${pct}%` }} />
                  </div>

                  {b.notes && <div className="small text-muted-2 mt-3">{b.notes}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        show={show}
        onClose={() => setShow(false)}
        title={editing ? 'Edit budget' : 'New budget'}
        size="lg"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={onSubmit}>{editing ? 'Save changes' : 'Create budget'}</button>
          </>
        }
      >
        <form onSubmit={onSubmit} noValidate>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Period</label>
              <SearchableSelect
                className={errors.budgetTypeId ? 'is-invalid' : ''}
                value={form.budgetTypeId}
                onChange={(budgetTypeId) => setForm({ ...form, budgetTypeId })}
                placeholder="Choose period..."
                searchPlaceholder="Search periods..."
                options={[{ value: '', label: 'Choose period...' }, ...types.map(t => ({ value: t.id, label: t.name }))]}
              />
              {errors.budgetTypeId && <div className="invalid-feedback">{errors.budgetTypeId}</div>}
            </div>
            <div className="col-md-6">
              <label className="form-label">Budget name</label>
              <input
                className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Weekly groceries"
              />
              {errors.name && <div className="invalid-feedback">{errors.name}</div>}
            </div>
            <div className="col-md-6">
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
            <div className="col-md-3">
              <label className="form-label">Start date</label>
              <input
                type="date"
                className={`form-control ${errors.startDate ? 'is-invalid' : ''}`}
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
              {errors.startDate && <div className="invalid-feedback">{errors.startDate}</div>}
            </div>
            <div className="col-md-3">
              <label className="form-label">End date</label>
              <input
                type="date"
                className={`form-control ${errors.endDate ? 'is-invalid' : ''}`}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
              {errors.endDate && <div className="invalid-feedback">{errors.endDate}</div>}
            </div>
            <div className="col-12">
              <label className="form-label">Notes (optional)</label>
              <textarea
                rows={2}
                className="form-control"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Anything you want to remember about this budget"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        show={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => remove(confirm.id)}
        title="Delete budget?"
        message={confirm ? `Delete "${confirm.name}"? This only works if no expenses have been logged against it yet.` : ''}
        confirmLabel="Delete"
        danger
      />
    </>
  );
}
