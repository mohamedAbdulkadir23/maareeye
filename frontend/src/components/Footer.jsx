import Brand from './Brand.jsx';

export default function Footer() {
  return (
    <footer className="public-footer mt-5">
      <div className="container d-flex flex-column flex-md-row gap-3 justify-content-between align-items-center">
        <Brand />
        <div className="small">
          (c) {new Date().getFullYear()} Maareeye. Personal budgeting, made simple.
        </div>
        <div className="d-flex gap-3 small">
          <a href="#" className="text-decoration-none text-muted-2">Privacy</a>
          <a href="#" className="text-decoration-none text-muted-2">Terms</a>
          <a href="mailto:hello@maareeye.app" className="text-decoration-none text-muted-2">hello@maareeye.app</a>
        </div>
      </div>
    </footer>
  );
}
