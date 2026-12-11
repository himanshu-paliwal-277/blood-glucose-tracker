import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="brand">Sweety</p>
          <p className="tagline">Blood glucose tracker</p>
        </div>
        {user ? (
          <div className="topbar-actions">
            <nav className="nav">
              <NavLink to="/" end>
                Readings
              </NavLink>
              <NavLink to="/reports">Reports</NavLink>
            </nav>
            <button type="button" className="button button-quiet" onClick={logout}>
              Log out
            </button>
          </div>
        ) : null}
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
