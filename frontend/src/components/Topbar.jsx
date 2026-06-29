import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (path) => { setOpen(false); navigate(path); };
  const onLogout = () => { setOpen(false); logout(); navigate('/login'); };

  const initials = (user?.fullName || user?.email || 'U')
    .split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="app-topbar">
      <button
        className="btn btn-ghost d-lg-none me-2"
        onClick={onMenu}
        aria-label="Open sidebar"
      >
        <i className="bi bi-list" />
      </button>
      <div className="d-none d-md-block text-muted-2 small">
        Welcome back, <span className="text-dark fw-semibold">{user?.fullName || 'there'}</span>
      </div>

      <div className="ms-auto d-flex align-items-center gap-2">
        <div className="dropdown" ref={ref} style={{ position: 'relative' }}>
          <button
            type="button"
            className="btn btn-ghost d-flex align-items-center gap-2"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center fw-semibold text-white"
              style={{ width: 32, height: 32, borderRadius: 10, background: 'linear-gradient(135deg,#6366F1,#22D3EE)' }}
            >{initials}</span>
            <span className="d-none d-md-inline small">{user?.email}</span>
            <i className={`bi bi-chevron-${open ? 'up' : 'down'} small`} />
          </button>
          {open && (
            <ul
              className="dropdown-menu dropdown-menu-end show"
              style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4 }}
            >
              <li>
                <button className="dropdown-item" onClick={() => go('/profile')}>
                  <i className="bi bi-person me-2" />Profile
                </button>
              </li>
              <li>
                <button className="dropdown-item" onClick={() => go('/profile#change-password')}>
                  <i className="bi bi-key me-2" />Change password
                </button>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button className="dropdown-item text-danger" onClick={onLogout}>
                  <i className="bi bi-box-arrow-right me-2" />Sign out
                </button>
              </li>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
