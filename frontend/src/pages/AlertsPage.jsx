import { useEffect, useState } from 'react';
import api from '../api/client';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Money from '../components/Money.jsx';
import { formatDateTime } from '../utils/format.js';

export default function AlertsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/alerts');
        setItems(data.alerts);
      } finally { setLoading(false); }
    })();
  }, []);

  return (
    <>
      <PageHeader
        title="Alerts"
        subtitle="Every time a save tipped a budget over -- in chronological order."
      />

      {loading ? (
        <div className="card-premium p-4 text-muted-2"><i className="bi bi-hourglass me-2" />Loading...</div>
      ) : items.length === 0 ? (
        <div className="card-premium">
          <EmptyState
            icon="bi-shield-check"
            title="No alerts yet"
            message="You haven't gone over any budget. Great job."
          />
        </div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {items.map(a => (
            <div key={a.id} className="alert-soft-danger p-3 rounded d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center gap-3">
                <span className="icon-wrap bg-danger-soft" style={{ width: 44, height: 44 }}>
                  <i className="bi bi-exclamation-triangle-fill" />
                </span>
                <div>
                  <div className="fw-semibold">{a.message}</div>
                  <div className="small">
                    Budget <strong>{a.budgetName}</strong> ({a.typeName}) &middot;
                    {' '}<Money value={a.spentAmount} /> spent of <Money value={a.budgetAmount} />
                  </div>
                  <div className="small text-muted-2">{formatDateTime(a.createdAt)}</div>
                </div>
              </div>
              <div className="text-end">
                <div className="text-muted-2 small">Exceeded by</div>
                <div className="h5 mb-0 text-danger"><Money value={a.exceededBy} /></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
