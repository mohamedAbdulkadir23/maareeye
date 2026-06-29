export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
      <div>
        <h2 className="mb-1">{title}</h2>
        {subtitle && <div className="text-muted-2">{subtitle}</div>}
      </div>
      {actions && <div className="d-flex gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}
