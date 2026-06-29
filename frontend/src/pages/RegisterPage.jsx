import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Brand from '../components/Brand.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'NGN'];

function getRequestErrorMessage(err, fallback) {
  if (err.response?.data?.error) return err.response.data.error;
  if (err.request) return 'Could not reach the API. Make sure the backend is running on http://localhost:4000.';
  return fallback;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { requestRegister, verifyRegister, loading } = useAuth();
  const toast = useToast();

  const [step, setStep] = useState('form');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '', currency: 'USD' });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [devCode, setDevCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const tickRef = useRef(null);

  useEffect(() => () => { if (tickRef.current) clearInterval(tickRef.current); }, []);

  const startCountdown = (seconds) => {
    setSecondsLeft(seconds);
    if (tickRef.current) clearInterval(tickRef.current);
    tickRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) { clearInterval(tickRef.current); return 0; }
        return s - 1;
      });
    }, 1000);
  };

  const onSubmitForm = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.fullName.trim().length < 2)            errs.fullName = 'Tell us your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email))         errs.email    = 'Enter a valid email';
    if (form.password.length < 8)                   errs.password = 'Use at least 8 characters';
    if (form.password !== form.confirm)             errs.confirm  = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      const data = await requestRegister({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        currency: form.currency,
      });
      if (data.devCode) {
        setDevCode(data.devCode);
        setCode(data.devCode);
        toast.success('Development code is shown on this page.');
      } else {
        setDevCode('');
        toast.success('We sent a 6-digit code to your email.');
      }
      startCountdown(data.expiresInSeconds || 180);
      setCodeError('');
      setStep('code');
    } catch (err) {
      toast.error(getRequestErrorMessage(err, 'Could not start registration'));
    }
  };

  const onSubmitCode = async (e) => {
    e.preventDefault();
    setCodeError('');
    if (!/^\d{6}$/.test(code.trim())) { setCodeError('Enter the 6-digit code from your email'); return; }
    try {
      await verifyRegister(form.email.trim().toLowerCase(), code.trim());
      toast.success('Account verified. Welcome to Maareeye!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Verification failed';
      setCodeError(msg);
      toast.error(msg);
    }
  };

  const onResend = async () => {
    try {
      const data = await requestRegister({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        currency: form.currency,
      });
      if (data.devCode) {
        setDevCode(data.devCode);
        setCode(data.devCode);
        toast.success('Development code is shown on this page.');
      } else {
        setDevCode('');
        toast.success('A new code has been sent.');
      }
      startCountdown(data.expiresInSeconds || 180);
      setCodeError('');
    } catch (err) {
      toast.error(getRequestErrorMessage(err, 'Could not resend code'));
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card-premium p-4 p-md-5">
            <div className="text-center mb-4">
              <Brand size="lg" />
              <h3 className="mt-3 mb-1">{step === 'form' ? 'Create your free account' : 'Verify your email'}</h3>
              <div className="text-muted-2 small">
                {step === 'form'
                  ? 'Start budgeting in under a minute.'
                  : <>We sent a 6-digit code to <strong>{form.email}</strong>. It expires in 3 minutes.</>}
              </div>
            </div>

            {step === 'form' ? (
              <form onSubmit={onSubmitForm} noValidate>
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label">Full name</label>
                    <input
                      className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Your full name"
                    />
                    {errors.fullName && <div className="invalid-feedback">{errors.fullName}</div>}
                  </div>
                  <div className="col-md-8">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                    />
                    {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Currency</label>
                    <SearchableSelect
                      value={form.currency}
                      onChange={(currency) => setForm({ ...form, currency })}
                      placeholder="Choose currency..."
                      searchPlaceholder="Search currencies..."
                      options={CURRENCIES.map(c => ({ value: c, label: c }))}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Password</label>
                    <div className="input-group">
                      <input
                        type={show ? 'text' : 'password'}
                        className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="At least 8 characters"
                      />
                      <button type="button" className="btn btn-ghost" onClick={() => setShow(s => !s)}>
                        <i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`} />
                      </button>
                      {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Confirm password</label>
                    <input
                      type={show ? 'text' : 'password'}
                      className={`form-control ${errors.confirm ? 'is-invalid' : ''}`}
                      value={form.confirm}
                      onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                      placeholder="Re-enter your password"
                    />
                    {errors.confirm && <div className="invalid-feedback">{errors.confirm}</div>}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary w-100 mt-4" disabled={loading}>
                  {loading ? 'Sending code...' : 'Send verification code'}
                </button>
              </form>
            ) : (
              <form onSubmit={onSubmitCode} noValidate>
                <div className="mb-3">
                  <label className="form-label">6-digit code</label>
                  {devCode && (
                    <div className="alert alert-soft-warning py-2 px-3 mb-3 small">
                      <strong>Development code:</strong> {devCode}
                    </div>
                  )}
                  <input
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    className={`form-control text-center ${codeError ? 'is-invalid' : ''}`}
                    style={{ fontSize: 22, letterSpacing: 6 }}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                  />
                  {codeError && <div className="invalid-feedback">{codeError}</div>}
                </div>

                <div className="d-flex justify-content-between align-items-center mb-3 small">
                  <span className={secondsLeft > 0 ? 'text-muted-2' : 'text-danger'}>
                    {secondsLeft > 0 ? <>Expires in <strong>{mm}:{ss}</strong></> : 'Code expired'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-link p-0 small"
                    onClick={onResend}
                    disabled={loading || secondsLeft > 150}
                    title={secondsLeft > 150 ? 'You can resend after 30 seconds' : 'Resend code'}
                  >
                    Resend code
                  </button>
                </div>

                <button type="submit" className="btn btn-primary w-100" disabled={loading || secondsLeft === 0}>
                  {loading ? 'Verifying...' : 'Verify and create account'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost w-100 mt-2"
                  onClick={() => { setStep('form'); setDevCode(''); if (tickRef.current) clearInterval(tickRef.current); setSecondsLeft(0); }}
                >
                  <i className="bi bi-arrow-left me-1" />Edit details
                </button>
              </form>
            )}

            <div className="text-center text-muted-2 small mt-4">
              Already have an account?{' '}
              <Link to="/login" className="text-decoration-none fw-semibold">Sign in</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
