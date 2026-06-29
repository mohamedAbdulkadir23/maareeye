import { useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});

  const onSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim())            errs.name    = 'Please tell us your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'A valid email helps us reply';
    if (form.message.trim().length < 10) errs.message = 'Please add a bit more detail (10+ chars)';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    toast.success('Thanks! We will get back to you soon.');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <section className="container py-5">
      <div className="row g-5">
        <div className="col-lg-5">
          <span className="section-eyebrow">Get in touch</span>
          <h1 className="mt-2 mb-3">We're glad you're here.</h1>
          <p className="text-muted-2">
            Questions, feedback, or feature ideas? Drop us a note and we'll reply within
            a couple of business days.
          </p>
          <ul className="list-unstyled text-muted-2 mt-4">
            <li className="mb-2"><i className="bi bi-envelope me-2 text-primary" /> hello@maareeye.app</li>
            <li className="mb-2"><i className="bi bi-geo-alt me-2 text-primary" /> Remote first &middot; built around the world</li>
            <li className="mb-2"><i className="bi bi-clock me-2 text-primary" /> Mon -- Fri, 9am -- 6pm</li>
          </ul>
        </div>

        <div className="col-lg-7">
          <div className="card-premium p-4">
            <form onSubmit={onSubmit} noValidate>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Your name</label>
                  <input
                    className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Jane Doe"
                  />
                  {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                </div>
                <div className="col-md-6">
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
                <div className="col-12">
                  <label className="form-label">Message</label>
                  <textarea
                    rows={5}
                    className={`form-control ${errors.message ? 'is-invalid' : ''}`}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="How can we help?"
                  />
                  {errors.message && <div className="invalid-feedback">{errors.message}</div>}
                </div>
              </div>
              <div className="mt-4 d-flex justify-content-end">
                <button type="submit" className="btn btn-primary">
                  Send message <i className="bi bi-send ms-1" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
