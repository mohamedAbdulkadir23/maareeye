import { Link, NavLink } from 'react-router-dom';
import Brand from './Brand.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user } = useAuth();
  return (
    <nav className="public-navbar sticky-top">
      <div className="container py-3 d-flex align-items-center">
        <Link to="/" className="text-decoration-none text-reset">
          <Brand />
        </Link>
        <div className="ms-auto d-flex align-items-center gap-2">
          <NavLink to="/"        className={({isActive}) => `btn btn-link text-decoration-none px-3 ${isActive ? 'fw-semibold' : 'text-muted-2'}`} end>Home</NavLink>
          <NavLink to="/about"   className={({isActive}) => `btn btn-link text-decoration-none px-3 ${isActive ? 'fw-semibold' : 'text-muted-2'}`}>About</NavLink>
          <NavLink to="/contact" className={({isActive}) => `btn btn-link text-decoration-none px-3 ${isActive ? 'fw-semibold' : 'text-muted-2'}`}>Contact</NavLink>
          {user ? (
            <Link to="/dashboard" className="btn btn-primary ms-2">Open dashboard</Link>
          ) : (
            <>
              <Link to="/login"    className="btn btn-ghost ms-2">Sign in</Link>
              <Link to="/register" className="btn btn-primary">Get started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
