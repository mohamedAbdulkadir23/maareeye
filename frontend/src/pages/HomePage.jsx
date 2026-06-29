import { Link } from 'react-router-dom';

const features = [
  { icon: 'bi-piggy-bank',     title: 'Smart budgets',       text: 'Build daily, weekly, or monthly budgets with start and end dates that fit your life.' },
  { icon: 'bi-receipt',        title: 'Track every expense', text: 'Log spending in seconds, attach a category, and see how it lands against your plan.' },
  { icon: 'bi-bell',           title: 'Overflow alerts',     text: 'Get an instant heads-up the moment a save tips you over your selected budget.' },
  { icon: 'bi-tags',           title: 'Custom categories',   text: 'Food, Bills, Transport, Health -- shape your categories around how you actually spend.' },
  { icon: 'bi-bar-chart-line', title: 'Clear reports',       text: 'See where the money goes with breakdowns by category, period, and budget.' },
  { icon: 'bi-shield-lock',    title: 'Private and secure',  text: 'Your data stays in your Oracle database. Authenticated APIs, hashed passwords.' },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="section-eyebrow">Personal Finance, Reimagined</span>
              <h1 className="mt-2 mb-3">
                Plan budgets. <br />
                Track spending. <br />
                <span style={{ background: 'linear-gradient(135deg,#6366F1,#22D3EE)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  Stay in control.
                </span>
              </h1>
              <p className="lead">
                Maareeye helps you build daily, weekly, and monthly budgets, log expenses
                in seconds, and warns you the second you go over.
              </p>
              <div className="d-flex gap-2 flex-wrap mt-3">
                <Link to="/register" className="btn btn-primary btn-lg">
                  Create free account <i className="bi bi-arrow-right ms-1" />
                </Link>
                <Link to="/about" className="btn btn-ghost btn-lg">Learn more</Link>
              </div>
              <div className="mt-4 small text-muted-2">
                <i className="bi bi-check2-circle text-success me-1" /> No credit card. No tracking.
              </div>
            </div>

            <div className="col-lg-6">
              <div className="hero-card">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <div className="text-muted-2 small">Monthly Plan</div>
                    <div className="h4 mb-0">$1,500.00</div>
                  </div>
                  <span className="badge bg-success-soft">On track</span>
                </div>
                <div className="progress mb-3">
                  <div className="progress-bar" style={{ width: '62%' }} />
                </div>
                <div className="d-flex justify-content-between small text-muted-2 mb-4">
                  <span>Spent <strong className="text-dark">$930</strong></span>
                  <span>Remaining <strong className="text-dark">$570</strong></span>
                </div>

                <div className="row g-2">
                  {[
                    { name: 'Groceries', amount: 24.50, color: '#10B981', icon: 'utensils' },
                    { name: 'Bus pass',  amount: 12.00, color: '#3B82F6', icon: 'bus' },
                    { name: 'Pharmacy',  amount: 65.00, color: '#EF4444', icon: 'heart' },
                  ].map((e) => (
                    <div key={e.name} className="col-12">
                      <div className="d-flex align-items-center gap-3 p-2 rounded" style={{ background: '#F8FAFF' }}>
                        <span className="icon-wrap" style={{ background: `${e.color}20`, color: e.color, width: 36, height: 36 }}>
                          <i className="bi bi-tag-fill" />
                        </span>
                        <div className="flex-grow-1 small">
                          <div className="fw-semibold text-dark">{e.name}</div>
                          <div className="text-muted-2">Today</div>
                        </div>
                        <div className="fw-semibold">${e.amount.toFixed(2)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="text-center mb-5">
          <span className="section-eyebrow">Features</span>
          <h2 className="mt-2">Everything you need to budget</h2>
          <p className="text-muted-2 mb-0">A focused toolset for the way real people spend.</p>
        </div>
        <div className="row g-4">
          {features.map((f) => (
            <div key={f.title} className="col-md-6 col-lg-4">
              <div className="feature-tile">
                <span className="icon"><i className={`bi ${f.icon}`} /></span>
                <h5 className="mb-1">{f.title}</h5>
                <p className="text-muted-2 mb-0">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container pb-5">
        <div className="card-premium p-4 p-md-5 text-center">
          <h3 className="mb-2">Ready to put your spending on autopilot?</h3>
          <p className="text-muted-2 mb-4">Create your first budget and log an expense in under a minute.</p>
          <Link to="/register" className="btn btn-primary btn-lg">
            Get started -- it's free
          </Link>
        </div>
      </section>
    </>
  );
}
