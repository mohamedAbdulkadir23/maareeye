export default function AboutPage() {
  return (
    <section className="container py-5">
      <div className="row align-items-center g-5">
        <div className="col-lg-6">
          <span className="section-eyebrow">About Maareeye</span>
          <h1 className="mt-2 mb-3">A budgeting tool that respects your time.</h1>
          <p className="text-muted-2">
            Maareeye is built around one idea: budgeting should help you make decisions in the moment,
            not become a chore at the end of the month. We focus on three things -- a quick way to
            plan, a fast way to log, and clear feedback when you go over.
          </p>
          <p className="text-muted-2">
            Behind the scenes, Maareeye stores your data in an Oracle database with proper relations,
            constraints, and indexes -- so reports stay accurate even when your data grows.
          </p>
        </div>
        <div className="col-lg-6">
          <div className="card-premium p-4">
            <div className="row g-4">
              {[
                { k: '3', label: 'Budget periods'   },
                { k: '6+', label: 'Default categories' },
                { k: 'Real-time', label: 'Overflow alerts' },
                { k: 'Per-user', label: 'Categories' },
              ].map((s) => (
                <div key={s.label} className="col-6">
                  <div className="card-stat p-3 h-100">
                    <div className="value text-primary">{s.k}</div>
                    <div className="label">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-2">
        {[
          { icon: 'bi-lightning-charge', title: 'Fast input', text: 'Log an expense in three taps -- amount, category, budget.' },
          { icon: 'bi-eye',              title: 'Honest feedback', text: 'See exactly how an expense lands against the budget the moment you save it.' },
          { icon: 'bi-graph-up',         title: 'Clear reports', text: 'Daily, weekly, monthly summaries. Category breakdowns. Budget vs actual.' },
        ].map((c) => (
          <div key={c.title} className="col-md-4">
            <div className="feature-tile">
              <span className="icon"><i className={`bi ${c.icon}`} /></span>
              <h5 className="mb-1">{c.title}</h5>
              <p className="text-muted-2 mb-0">{c.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
