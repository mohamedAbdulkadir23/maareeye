export default function SummaryCard({ label, value, icon, tone = 'primary', sub }) {
  return (
    <div className="card-stat p-3 h-100">
      <div className="d-flex align-items-start gap-3">
        <span className={`icon-wrap bg-${tone}-soft`}>
          <i className={`bi ${icon}`} />
        </span>
        <div className="flex-grow-1">
          <div className="label">{label}</div>
          <div className="value">{value}</div>
          {sub && <div className="small text-muted-2 mt-1">{sub}</div>}
        </div>
      </div>
    </div>
  );
}
