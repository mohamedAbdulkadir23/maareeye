import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import Brand from '../components/Brand.jsx';
import client from '../api/client.js';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState('email'); // 'email', 'code', 'password'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [timer, setTimer] = useState(0);

  // Timer effect for code expiration
  useEffect(() => {
    if (step !== 'code' || timer === 0) return;
    const interval = setInterval(() => {
      setTimer(t => {
        if (t <= 1) {
          setStep('email');
          toast.warning('Code expired. Please request a new one.');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [step, timer, toast]);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = 'Enter a valid email address';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const response = await client.post('/auth/forgot-password/request', { email: email.trim() });
      setTimer(Math.floor(response.data.expiresInSeconds || 180));
      if (response.data.devCode) {
        toast.info(`Dev code: ${response.data.devCode}`);
      }
      toast.success('Verification code sent to your email');
      setStep('code');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not send reset email');
    } finally {
      setLoading(false);
    }
  };

  const handleCodeSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (code.length !== 6 || !/^\d+$/.test(code)) errs.code = 'Code must be 6 digits';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await client.post('/auth/forgot-password/validate', {
        email: email.trim(),
        code: code.trim(),
      });
      setStep('password');
      setErrors({});
    } catch (err) {
      if (err.response?.status === 401) {
        setErrors({ code: 'Incorrect reset code' });
      } else if (err.response?.status === 410) {
        toast.error(err.response.data?.error || 'Code expired. Request a new one.');
        setStep('email');
      } else {
        toast.error(err.response?.data?.error || 'Could not validate code');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!newPassword) errs.newPassword = 'Password is required';
    else if (newPassword.length < 8) errs.newPassword = 'Password must be at least 8 characters';
    if (newPassword !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const response = await client.post('/auth/forgot-password/verify', {
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });
      toast.success('Password reset successfully!');
      // Store token if needed
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
      }
      navigate('/login', { replace: true });
    } catch (err) {
      if (err.response?.status === 401) {
        setStep('code');
        setCode('');
        toast.error('Invalid code. Please try again.');
      } else {
        toast.error(err.response?.data?.error || 'Could not reset password');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="card-premium p-4 p-md-5">
            <div className="text-center mb-4">
              <Brand size="lg" />
              <h3 className="mt-3 mb-1">Reset your password</h3>
              <div className="text-muted-2 small">We'll help you get back into your account.</div>
            </div>

            {step === 'email' && (
              <form onSubmit={handleEmailSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label">Email address</label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-envelope" /></span>
                    <input
                      type="email"
                      autoComplete="email"
                      autoFocus
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      disabled={loading}
                    />
                    {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                  </div>
                  <small className="text-muted-2 mt-2 d-block">
                    Enter the email address associated with your account.
                  </small>
                </div>
                <button type="submit" className="btn btn-primary w-100 mt-2" disabled={loading}>
                  {loading ? 'Sending...' : 'Send reset code'}
                </button>
              </form>
            )}

            {step === 'code' && (
              <form onSubmit={handleCodeSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label">
                    Verification code
                    <small className="text-danger ms-1">
                      ({timer}s)
                    </small>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-shield-check" /></span>
                    <input
                      type="text"
                      maxLength="6"
                      autoComplete="off"
                      autoFocus
                      className={`form-control text-center fs-5 font-monospace ${errors.code ? 'is-invalid' : ''}`}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                    />
                    {errors.code && <div className="invalid-feedback">{errors.code}</div>}
                  </div>
                  <small className="text-muted-2 mt-2 d-block">
                    Enter the 6-digit code we sent to <strong>{email}</strong>
                  </small>
                </div>
                <button type="submit" className="btn btn-primary w-100 mt-2">
                  Verify code
                </button>
                <button
                  type="button"
                  className="btn btn-ghost w-100 mt-2"
                  onClick={() => {
                    setStep('email');
                    setCode('');
                    setTimer(0);
                  }}
                >
                  Change email
                </button>
              </form>
            )}

            {step === 'password' && (
              <form onSubmit={handlePasswordSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label">New password</label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-lock" /></span>
                    <input
                      type={show ? 'text' : 'password'}
                      autoComplete="new-password"
                      autoFocus
                      className={`form-control ${errors.newPassword ? 'is-invalid' : ''}`}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShow(s => !s)}
                    >
                      <i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`} />
                    </button>
                    {errors.newPassword && <div className="invalid-feedback d-block">{errors.newPassword}</div>}
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label">Confirm password</label>
                  <div className="input-group">
                    <span className="input-group-text"><i className="bi bi-lock" /></span>
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowConfirm(s => !s)}
                    >
                      <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`} />
                    </button>
                    {errors.confirmPassword && <div className="invalid-feedback d-block">{errors.confirmPassword}</div>}
                  </div>
                  <small className="text-muted-2 mt-2 d-block">
                    Must be at least 8 characters long.
                  </small>
                </div>

                <button type="submit" className="btn btn-primary w-100 mt-2" disabled={loading}>
                  {loading ? 'Resetting...' : 'Reset password'}
                </button>
              </form>
            )}

            <div className="text-center text-muted-2 small mt-4">
              Remember your password? <Link to="/login" className="text-decoration-none fw-semibold">Sign in</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
