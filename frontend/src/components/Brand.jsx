export default function Brand({ size = 'md' }) {
  const wrap = size === 'lg' ? 42 : 34;
  return (
    <div className="d-inline-flex align-items-center gap-2">
      <span className="brand-mark" style={{ width: wrap, height: wrap }}>
        <i className="bi bi-graph-up-arrow" />
      </span>
      <span className="brand-text">Maareeye</span>
    </div>
  );
}
