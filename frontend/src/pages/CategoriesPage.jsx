import { useEffect, useState } from 'react';
import api from '../api/client';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import { useToast } from '../context/ToastContext.jsx';

const COLORS = ['#6366F1', '#22D3EE', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#3B82F6'];
const ICONS = [
  { value: 'tag',          label: 'Tag' },
  { value: 'utensils',     label: 'Food' },
  { value: 'car',          label: 'Transport' },
  { value: 'home',         label: 'Home' },
  { value: 'bag',          label: 'Shopping' },
  { value: 'heart-pulse',  label: 'Health' },
  { value: 'book',         label: 'Education' },
  { value: 'controller',   label: 'Entertainment' },
  { value: 'gift',         label: 'Gifts' },
  { value: 'file-invoice', label: 'Bills' },
];

const ICON_MAP = {
  tag: 'bi-tag-fill', utensils: 'bi-cup-hot', car: 'bi-car-front',
  home: 'bi-house', bag: 'bi-bag', 'heart-pulse': 'bi-heart-pulse',
  book: 'bi-book', controller: 'bi-controller', gift: 'bi-gift',
  'file-invoice': 'bi-receipt-cutoff',
};

const empty = { name: '', icon: 'tag', color: '#6366F1' };

export default function CategoriesPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories');
      setItems(data.categories);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(empty); setErrors({}); setShow(true); };
  const openEdit   = (cat) => {
    setEditing(cat);
    setForm({ name: cat.name, icon: cat.icon || 'tag', color: cat.color || '#6366F1' });
    setErrors({});
    setShow(true);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      if (editing) {
        await api.put(`/categories/${editing.id}`, form);
        toast.success('Category updated');
      } else {
        await api.post('/categories', form);
        toast.success('Category created');
      }
      setShow(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save category');
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      toast.success('Category deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not delete category');
    }
  };

  const filtered = items.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Organise expenses with the categories that fit how you spend."
        actions={
          <button className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" /> New category
          </button>
        }
      />

      <div className="card-premium p-3 mb-3">
        <div className="input-group">
          <span className="input-group-text"><i className="bi bi-search" /></span>
          <input
            className="form-control"
            placeholder="Search categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card-premium p-0">
        {loading ? (
          <div className="p-4 text-muted-2"><i className="bi bi-hourglass me-2" />Loading...</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="bi-tags"
            title="No categories"
            message={items.length ? 'Nothing matches that search.' : 'Create your first category to start logging expenses.'}
            action={<button className="btn btn-primary" onClick={openCreate}>New category</button>}
          />
        ) : (
          <div className="table-responsive">
            <table className="table mb-0">
              <thead><tr><th>Category</th><th>Icon</th><th>Color</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span className="icon-wrap" style={{ background: `${c.color}22`, color: c.color, width: 36, height: 36 }}>
                          <i className={`bi ${ICON_MAP[c.icon] || 'bi-tag-fill'}`} />
                        </span>
                        <span className="fw-semibold">{c.name}</span>
                      </div>
                    </td>
                    <td className="text-muted-2">{c.icon}</td>
                    <td><span className="badge" style={{ background: `${c.color}22`, color: c.color }}>{c.color}</span></td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-ghost me-1" onClick={() => openEdit(c)}>
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        className="btn btn-sm btn-ghost text-danger"
                        onClick={() => setConfirm({ id: c.id, name: c.name })}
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
        title={editing ? 'Edit category' : 'New category'}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShow(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={onSubmit}>{editing ? 'Save changes' : 'Create category'}</button>
          </>
        }
      >
        <form onSubmit={onSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label">Name</label>
            <input
              autoFocus
              className={`form-control ${errors.name ? 'is-invalid' : ''}`}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Groceries"
            />
            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
          </div>
          <div className="mb-3">
            <label className="form-label">Icon</label>
            <SearchableSelect
              value={form.icon}
              onChange={(icon) => setForm({ ...form, icon })}
              placeholder="Choose icon..."
              searchPlaceholder="Search icons..."
              options={ICONS}
            />
          </div>
          <div className="mb-2">
            <label className="form-label">Color</label>
            <div className="d-flex flex-wrap gap-2">
              {COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className="border-0"
                  style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: c, outline: form.color === c ? '3px solid #0F172A33' : 'none',
                  }}
                  aria-label={`color ${c}`}
                />
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        show={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => remove(confirm.id)}
        title="Delete category?"
        message={confirm ? `This will permanently remove "${confirm.name}" and any expenses under it.` : ''}
        confirmLabel="Delete"
        danger
      />
    </>
  );
}
