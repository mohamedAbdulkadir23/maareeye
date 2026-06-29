import { useEffect, useState } from 'react';
import api from '../api/client';
import PageHeader from '../components/PageHeader.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY', 'NGN'];

export default function ProfilePage() {
  const { user, setUser, refresh } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({ fullName: '', currency: 'USD' });
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (user) setProfile({ fullName: user.fullName || '', currency: user.currency || 'USD' });
  }, [user]);

  useEffect(() => { refresh().catch(() => {}); /* eslint-disable-next-line */ }, []);

  useEffect(() => {
    if (window.location.hash === '#change-password') {
      const el = document.getElementById('change-password');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const onSaveProfile = async (e) => {
    e.preventDefault();
    setErrors({});
    if (!profile.fullName.trim()) { setErrors({ fullName: 'Name is required' }); return; }
    setSavingProfile(true);
    try {
      const { data } = await api.put('/users/me', profile);
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update profile');
    } finally { setSavingProfile(false); }
  };

  const onChangePwd = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!pwd.current)             errs.current = 'Enter your current password';
    if (!pwd.next || pwd.next.length < 8) errs.next = 'Use at least 8 characters';
    if (pwd.next !== pwd.confirm) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingPwd(true);
    try {
      await api.put('/users/me/password', {
        currentPassword: pwd.current,
        newPassword: pwd.next,
      });
      toast.success('Password updated');
      setPwd({ current: '', next: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not change password');
    } finally { setSavingPwd(false); }
  };

  return (
    <>
      <PageHeader title="Profile" subtitle="Update your account details and password." />

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card-premium p-4 h-100">
            <h5 className="mb-3">Account info</h5>
            <form onSubmit={onSaveProfile} noValidate>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <input className="form-control" value={user?.email || ''} disabled />
              </div>
              <div className="mb-3">
                <label className="form-label">Full name</label>
                <input
                  className={`form-control ${errors.fullName ? 'is-invalid' : ''}`}
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                />
                {errors.fullName && <div className="invalid-feedback">{errors.fullName}</div>}
              </div>
              <div className="mb-3">
                <label className="form-label">Currency</label>
                <SearchableSelect
                  value={profile.currency}
                  onChange={(currency) => setProfile({ ...profile, currency })}
                  placeholder="Choose currency..."
                  searchPlaceholder="Search currencies..."
                  options={CURRENCIES.map(c => ({ value: c, label: c }))}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-6" id="change-password">
          <div className="card-premium p-4 h-100">
            <h5 className="mb-3">Change password</h5>
            <form onSubmit={onChangePwd} noValidate>
              <div className="mb-3">
                <label className="form-label">Current password</label>
                <input
                  type="password"
                  className={`form-control ${errors.current ? 'is-invalid' : ''}`}
                  value={pwd.current}
                  onChange={(e) => setPwd({ ...pwd, current: e.target.value })}
                />
                {errors.current && <div className="invalid-feedback">{errors.current}</div>}
              </div>
              <div className="mb-3">
                <label className="form-label">New password</label>
                <input
                  type="password"
                  className={`form-control ${errors.next ? 'is-invalid' : ''}`}
                  value={pwd.next}
                  onChange={(e) => setPwd({ ...pwd, next: e.target.value })}
                />
                {errors.next && <div className="invalid-feedback">{errors.next}</div>}
              </div>
              <div className="mb-3">
                <label className="form-label">Confirm new password</label>
                <input
                  type="password"
                  className={`form-control ${errors.confirm ? 'is-invalid' : ''}`}
                  value={pwd.confirm}
                  onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })}
                />
                {errors.confirm && <div className="invalid-feedback">{errors.confirm}</div>}
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingPwd}>
                {savingPwd ? 'Saving...' : 'Update password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
