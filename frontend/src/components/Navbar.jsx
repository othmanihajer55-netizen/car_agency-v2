import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" aria-label="Roadify home">
          <Logo />
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/cars">Cars</NavLink>
          <Link to="/cars?sort=price-asc">Deals</Link>
          <a href="/#locations">Locations</a>
          <a href="/#services">Services</a>
          <a href="/#about">About</a>
          {user && <NavLink to="/reservations">My trips</NavLink>}
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="muted small hide-sm">Hi, {user.name.split(' ')[0]}</span>
              <button className="btn btn-ghost btn-small" onClick={handleSignOut}>Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-small">Sign In</Link>
              <Link to="/cars" className="btn btn-primary btn-small">Book Now</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
