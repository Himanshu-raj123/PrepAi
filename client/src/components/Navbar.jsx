import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (isAuthenticated) return null;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const navLink = (to, label) => (
    <Link
      to={to}
      style={{
        color: location.pathname === to ? '#4f46e5' : '#475569',
        fontWeight: 600,
        fontSize: '0.85rem',
        textDecoration: 'none',
        padding: '8px 14px',
        borderRadius: '8px',
        background: location.pathname === to ? 'rgba(79, 70, 229, 0.08)' : 'transparent',
        transition: 'all 0.2s',
      }}
    >
      {label}
    </Link>
  );

  return (
    <nav
      style={{
        background: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(24px)',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      <div
        className="page-wrap"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '64px',
        }}
      >
        {/* Logo */}
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}
        >
          <div
            style={{
              width: '34px',
              height: '34px',
              background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              borderRadius: '9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              boxShadow: '0 4px 10px rgba(79, 70, 229, 0.2)',
            }}
          >
            🎯
          </div>
          <span className="gradient-text" style={{ fontSize: '1.15rem' }}>PrepAI</span>
        </Link>

        {/* Right side navigation links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {isAuthenticated ? (
            <>
              {navLink('/dashboard', 'Dashboard')}
              {navLink('/resume', 'Resume Analyzer')}
              {navLink('/career', 'Career Assistant')}
              {navLink('/profile', 'My Profile')}
              <div
                style={{
                  width: '1px',
                  height: '20px',
                  background: '#e2e8f0',
                  margin: '0 6px',
                }}
              />
              <Link
                to="/profile"
                style={{
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#fff',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.2)',
                  }}
                >
                  {initials}
                </div>
              </Link>
              <button
                onClick={handleLogout}
                style={{
                  background: 'rgba(220, 38, 38, 0.08)',
                  color: '#dc2626',
                  border: '1px solid rgba(220, 38, 38, 0.18)',
                  borderRadius: '8px',
                  padding: '6px 14px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  marginLeft: '8px',
                }}
                onMouseEnter={e => {
                  e.target.style.background = 'rgba(220, 38, 38, 0.14)';
                }}
                onMouseLeave={e => {
                  e.target.style.background = 'rgba(220, 38, 38, 0.08)';
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" style={{ textDecoration: 'none' }}>
                <button className="btn-ghost" style={{ padding: '8px 18px' }}>
                  Login
                </button>
              </Link>
              <Link to="/register" style={{ textDecoration: 'none' }}>
                <button className="btn-primary" style={{ padding: '8px 18px' }}>
                  Get Started
                </button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
