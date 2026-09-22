import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  FileText, 
  Award, 
  Settings, 
  Compass, 
  Sun, 
  Moon, 
  LogOut, 
  Search, 
  Bell,
  Cpu,
  History
} from 'lucide-react';

/**
 * SidebarLayout wrapper
 * Configures fixed sidebar and top navigation according to SaaS specifications.
 */
const SidebarLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Dark/Light Theme state
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Helper to determine title & breadcrumb based on pathname
  const getPageInfo = (path) => {
    if (path === '/dashboard') return { title: 'Dashboard', breadcrumb: 'App / Dashboard' };
    if (path === '/resume') return { title: 'Resume Review', breadcrumb: 'App / Resume Review' };
    if (path === '/resume/new') return { title: 'Scan Resume', breadcrumb: 'Resume Review / New' };
    if (path === '/career') return { title: 'Career Guidance', breadcrumb: 'App / Career Guidance' };
    if (path === '/career/new') return { title: 'Adjust Roadmap', breadcrumb: 'Career Guidance / Adjust' };
    if (path === '/interview') return { title: 'Mock Interviews', breadcrumb: 'App / Mock Interviews' };
    if (path === '/interview/new') return { title: 'Configure Practice', breadcrumb: 'Mock Interviews / Configure' };
    if (path === '/progress') return { title: 'Progress & Analytics', breadcrumb: 'App / Progress' };
    if (path === '/profile') return { title: 'Settings', breadcrumb: 'App / Settings' };
    return { title: 'PrepAI Center', breadcrumb: 'App / Workspace' };
  };

  const pageInfo = getPageInfo(location.pathname);

  const navLink = (to, label, IconComponent) => {
    const isActive = location.pathname === to || (to !== '/dashboard' && location.pathname.startsWith(to));
    
    return (
      <Link
        to={to}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '10px 14px',
          borderRadius: '8px',
          textDecoration: 'none',
          color: isActive ? 'var(--tag-text-blue)' : 'var(--text-secondary)',
          background: isActive ? 'var(--tag-bg-blue)' : 'transparent',
          fontWeight: 700,
          fontSize: '14px',
          transition: 'all 0.2s',
          border: isActive ? '1px solid var(--border-color)' : '1px solid transparent',
        }}
      >
        <IconComponent size={16} strokeWidth={2.2} />
        <span>{label}</span>
      </Link>
    );
  };

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      
      {/* PERSISTENT FIXED LEFT NAVIGATION SIDEBAR */}
      <aside style={{
        width: '260px',
        flexShrink: 0,
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '24px 20px',
        position: 'sticky',
        top: 0,
        height: '100vh',
        zIndex: 60
      }}>
        
        {/* Top Header Logo & Navigation Menu Links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', overflowY: 'auto' }}>
          
          {/* Logo */}
          <Link to="/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
            <div style={{
              width: '36px',
              height: '36px',
              background: 'linear-gradient(135deg, #2563eb, #8b5cf6)',
              borderRadius: '9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 10px rgba(37, 99, 235, 0.2)'
            }}>
              <Cpu size={18} color="#fff" />
            </div>
            <span className="gradient-text" style={{ fontSize: '20px', fontWeight: 800 }}>PrepAI</span>
          </Link>

          {/* Navigation Links Menu - Cleaned up to unique routes */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {navLink('/dashboard', 'Dashboard', LayoutDashboard)}
            {navLink('/resume', 'Resume Review', FileText)}
            {navLink('/career', 'Career Guidance', Compass)}
            {navLink('/interview', 'Mock Interviews', Award)}
            {navLink('/progress', 'Progress', History)}
            {navLink('/profile', 'Settings', Settings)}
          </nav>
        </div>

        {/* Sidebar Footer Logout CTA */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '16px' }}>
          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 14px',
              width: '100%',
              borderRadius: '8px',
              background: 'transparent',
              border: 'none',
              color: 'var(--tag-text-red)',
              fontWeight: 700,
              fontSize: '14px',
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--tag-bg-red)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* RIGHT SIDE MAIN WRAPPER CONTAINER */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        
        {/* STICKY TOP NAVIGATION BAR */}
        <header style={{
          height: '70px',
          background: 'var(--glass-bg)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 32px',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}>
          {/* Title & Breadcrumbs */}
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              {pageInfo.breadcrumb}
            </div>
            <h1 style={{ fontSize: '18px', fontWeight: 800, marginTop: '2px', color: 'var(--text-primary)', margin: 0 }}>
              {pageInfo.title}
            </h1>
          </div>

          {/* Search bar */}
          <div style={{ position: 'relative', width: '320px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              className="inp" 
              placeholder="Search mock sessions, skills, checklists..." 
              style={{ paddingLeft: '36px', height: '40px', fontSize: '14px' }}
            />
          </div>

          {/* Settings / Notifications / Theme toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {/* Notification Bell */}
            <button 
              className="btn-ghost" 
              style={{ padding: '8px', border: 'none', background: 'transparent', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Bell size={18} color="var(--text-secondary)" />
              <span style={{
                position: 'absolute', top: '6px', right: '6px',
                width: '8px', height: '8px', background: '#ef4444',
                borderRadius: '50%'
              }} />
            </button>

            {/* Theme Toggle Button */}
            <button 
              onClick={toggleTheme} 
              className="btn-ghost" 
              style={{ padding: '8px', border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {theme === 'light' ? (
                <Moon size={18} color="var(--text-secondary)" />
              ) : (
                <Sun size={18} color="var(--text-secondary)" />
              )}
            </button>

            <div style={{ width: '1px', height: '24px', background: 'var(--border-color)' }} />

            {/* User Profile avatar bubble */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '36px', height: '36px',
                borderRadius: '50%', background: 'var(--accent-color)',
                color: '#fff', fontWeight: 800, fontSize: '14px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: 'var(--shadow-soft)'
              }}>
                {initials}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {user?.name || 'Candidate'}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  Premium account
                </span>
              </div>
            </div>

          </div>

        </header>

        {/* SCROLLABLE MAIN CONTENT BODY */}
        <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            {children}
          </div>
        </main>

      </div>

    </div>
  );
};

export default SidebarLayout;
