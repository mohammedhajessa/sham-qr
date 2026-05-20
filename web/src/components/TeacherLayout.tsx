import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { authActions } from '../store/authSlice.js';
import { logout } from '../lib/api/auth.js';
import { Avatar } from './ui.js';
import * as Icons from './Icons.js';
import { useTheme } from '../hooks/useTheme.js';
import shamUrl from '../assets/sham.jpg';
import ar, { setLocale, getLocale } from '../lib/ar.js';

const THEME_CYCLE = ['light', 'dark', 'system'] as const;

export default function TeacherLayout() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { mode, change } = useTheme();

  const NAV = [
    { to: '/teacher',               label: ar.groups.title,       icon: Icons.Layers,    end: true },
    { to: '/teacher/sessions',      label: ar.dashboard.recentSessions, icon: Icons.Clock },
    { to: '/teacher/sessions/new',  label: ar.groups.addSlot,     icon: Icons.PlusCircle },
    { to: '/ultrasonic-test',       label: 'اختبار الصوت',      icon: Icons.Radio },
    { to: '/teacher/profile',       label: ar.nav.profile,         icon: Icons.User },
  ];

  const doLogout = async () => {
    try { await logout(); } catch { /* ignore */ }
    dispatch(authActions.cleared());
    navigate('/login');
  };

  const cycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(mode as (typeof THEME_CYCLE)[number]);
    const next = THEME_CYCLE[(idx < 0 ? 0 : idx + 1) % THEME_CYCLE.length];
    if (next) change(next);
  };

  const ThemeIcon = mode === 'dark' ? Icons.Moon : mode === 'system' ? Icons.Monitor : Icons.Sun;

  const closeSidebar = () => setOpen(false);

  return (
    <div className="app-shell">
      {open && <div className="sidebar-backdrop" onClick={closeSidebar} />}

      <aside className={`sidebar${open ? ' open' : ''}`} style={{ position: 'relative' }}>
        <button className="sidebar-mobile-close" onClick={closeSidebar} aria-label="Close menu">
          <Icons.X size={16} />
        </button>

        <div className="sidebar-logo">
          <img src={shamUrl} width="36" height="36" alt="Sham University"
            style={{ borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.3)' }} />
          <div>
            <div className="sidebar-logo-name">{ar.appName}</div>
            <div className="sidebar-logo-role">{ar.users.roles.TEACHER}</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Teacher navigation">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end ?? false}
              onClick={closeSidebar}
              className={({ isActive }) => `sidebar-nav-item${isActive ? ' active' : ''}`}
            >
              <span className="sidebar-nav-icon"><Icon size={16} /></span>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <Avatar name={user?.fullName ?? '?'} size={36} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="sidebar-user-name">{user?.fullName}</div>
            <div className="sidebar-user-sub">{user?.email}</div>
          </div>
          <button
            className="sidebar-logout"
            onClick={() => setLocale(getLocale() === 'ar' ? 'en' : 'ar')}
            title={getLocale() === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            aria-label="Switch language"
            style={{ marginRight: 6 }}
          >
            {getLocale() === 'ar' ? 'EN' : 'AR'}
          </button>
          <button
            className="sidebar-logout"
            onClick={cycleTheme}
            title={`Theme: ${mode}`}
            aria-label="Toggle theme"
            style={{ marginRight: 2 }}
          >
            <ThemeIcon size={15} />
          </button>
          <button className="sidebar-logout" onClick={doLogout} title="Log out" aria-label="Log out">
            <Icons.LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="shell-content">
        <div className="mobile-bar">
          <button className="mobile-bar-hamburger" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icons.Menu size={20} />
          </button>
          <img src={shamUrl} width="28" height="28" alt=""
            style={{ borderRadius: '50%', objectFit: 'cover' }} />
          <span className="mobile-bar-logo">{ar.appName}</span>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
