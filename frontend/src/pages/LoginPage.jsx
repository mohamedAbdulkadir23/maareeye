import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Brand from '../components/Brand.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email address';
    if (!form.password)                     errs.password = 'Password is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await login(form.email.trim(), form.password);
      toast.success('Welcome back!');
      const dest = location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not sign in');
    }
  };

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="card-premium p-4 p-md-5">
            <div className="text-center mb-4">
              <Brand size="lg" />
              <h3 className="mt-3 mb-1">Welcome back</h3>
              <div className="text-muted-2 small">Sign in to manage your budgets.</div>
            </div>

            <form onSubmit={onSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <div className="input-group">
                  <span className="input-group-text"><i className="bi bi-envelope" /></span>
                  <input
                    type="email" autoComplete="email" autoFocus
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                  {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Password</label>
                <div className="input-group">
                  <span className="input-group-text"><i className="bi bi-lock" /></span>
                  <input
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Enter your password"
                  />
                  <button type="button" className="btn btn-ghost" onClick={() => setShow(s => !s)}>
                    <i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`} />
                  </button>
                  {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
                </div>
                <div className="text-end mt-2">
                  <Link to="/forgot-password" className="text-decoration-none small">Forgot password?</Link>
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-100 mt-2" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div className="text-center text-muted-2 small mt-4">
              No account? <Link to="/register" className="text-decoration-none fw-semibold">Create one</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
