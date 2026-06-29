export default function EmptyState({ icon = 'bi-inbox', title, message, action }) {
  return (
    <div className="empty-state">
      <i className={`bi ${icon}`} />
      <h5 className="mt-2 mb-1 text-dark">{title}</h5>
      {message && <div className="text-muted-2 mb-3">{message}</div>}
      {action}
    </div>
  );
}
