import { NavLink } from 'react-router-dom';
import Brand from './Brand.jsx';

const items = [
  { to: '/dashboard',  icon: 'bi-grid-1x2',         label: 'Dashboard' },
  { to: '/budgets',    icon: 'bi-piggy-bank',       label: 'Budgets' },
  { to: '/expenses',   icon: 'bi-receipt',          label: 'Expenses' },
  { to: '/categories', icon: 'bi-tags',             label: 'Categories' },
  { to: '/alerts',     icon: 'bi-bell',             label: 'Alerts' },
  { to: '/reports',    icon: 'bi-bar-chart-line',   label: 'Reports' },
  { to: '/assistant',  icon: 'bi-stars',            label: 'Assistant' },
  { to: '/profile',    icon: 'bi-person-circle',    label: 'Profile' },
];

export default function Sidebar({ open, onClose }) {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand"><Brand /></div>
      <nav className="d-flex flex-column gap-1 mt-3">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            className="nav-link"
            onClick={onClose}
          >
            <i className={`bi ${it.icon}`} />
            <span>{it.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="fw-semibold text-dark mb-1">Tip</div>
        Use Reports to spot which categories drift over budget.
      </div>
    </aside>
  );
}
