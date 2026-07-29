import { useState, useSyncExternalStore, type ElementType } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { authActions } from '../store/authSlice.js';
import { logout } from '../lib/api/auth.js';
import * as Icons from './Icons.js';
import { useTheme as useAppTheme } from '../hooks/useTheme.js';
import shamUrl from '../assets/sham.jpg';
import ar, { setLocale, getLocale } from '../lib/ar.js';

import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import MuiAvatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import Stack from '@mui/material/Stack';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

const DRAWER_WIDTH = 260;
const DRAWER_MINI_WIDTH = 72;
const SIDEBAR_COLLAPSED_KEY = 'sa-sidebar-collapsed';
const THEME_CYCLE = ['light', 'dark', 'system'] as const;

export type ShellNavItem = {
  to: string;
  label: string;
  icon: ElementType<{ sx?: object }>;
  end?: boolean;
};

type AppShellLayoutProps = {
  nav: ShellNavItem[];
  roleLabel: string;
};

function subscribeLocale(cb: () => void) {
  window.addEventListener('localechange', cb);
  return () => window.removeEventListener('localechange', cb);
}

function readCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
}

export default function AppShellLayout({ nav, roleLabel }: AppShellLayoutProps) {
  useSyncExternalStore(subscribeLocale, getLocale, () => 'ar' as const);
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const { mode, change } = useAppTheme();

  const muiTheme = useTheme();
  const isDesktop = useMediaQuery(muiTheme.breakpoints.up('md'));
  const isRtl = muiTheme.direction === 'rtl';
  const isDark = muiTheme.palette.mode === 'dark';

  const drawerWidth = collapsed ? DRAWER_MINI_WIDTH : DRAWER_WIDTH;
  const drawerTransition = muiTheme.transitions.create('width', {
    easing: muiTheme.transitions.easing.sharp,
    duration: muiTheme.transitions.duration.enteringScreen,
  });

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
  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  const closeMobile = () => setMobileOpen(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      return next;
    });
  };

  const CollapseIcon = collapsed
    ? (isRtl ? Icons.ChevronLeft : Icons.ChevronRight)
    : (isRtl ? Icons.ChevronRight : Icons.ChevronLeft);

  const tooltipSide = isRtl ? 'left' : 'right';

  const initials = (user?.fullName ?? '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');

  const sidebarBg = isDark ? '#0b1929' : '#1B3F7A';

  const drawerPaperSx = {
    width: drawerWidth,
    boxSizing: 'border-box' as const,
    transition: drawerTransition,
    overflowX: 'hidden',
  };

  const drawerContent = (mini: boolean) => (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        bgcolor: sidebarBg,
        color: 'rgba(255,255,255,0.72)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: mini ? 'center' : 'space-between',
          gap: mini ? 0 : 1.5,
          px: mini ? 1 : 2.5,
          py: 2,
          minHeight: 72,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            flex: mini ? undefined : 1,
            minWidth: 0,
            justifyContent: mini ? 'center' : 'flex-start',
          }}
        >
          <Box
            component="img"
            src={shamUrl}
            alt="Sham University"
            sx={{
              width: mini ? 36 : 40,
              height: mini ? 36 : 40,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid rgba(255,255,255,0.3)',
              flexShrink: 0,
            }}
          />
          {!mini && (
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 700, lineHeight: 1.3 }}>
                {ar.appName}
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}
              >
                {roleLabel}
              </Typography>
            </Box>
          )}
        </Box>

        {isDesktop && !mini && (
          <Tooltip title={ar.shell.collapseSidebar}>
            <IconButton
              size="small"
              onClick={toggleCollapsed}
              aria-label={ar.shell.collapseSidebar}
              sx={{ color: 'rgba(255,255,255,0.6)', flexShrink: 0 }}
            >
              <CollapseIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />

      <List component="nav" sx={{ flex: 1, py: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        {nav.map(({ to, label, icon: Icon, end }) => {
          const button = (
            <ListItemButton
              key={to}
              component={NavLink}
              to={to}
              end={end}
              onClick={closeMobile}
              sx={{
                color: 'rgba(255,255,255,0.72)',
                mx: mini ? 0.75 : 1,
                px: mini ? 1 : 2,
                borderRadius: 2,
                mb: 0.25,
                justifyContent: mini ? 'center' : 'flex-start',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                '&.active': {
                  bgcolor: 'rgba(255,255,255,0.14)',
                  color: '#fff',
                  fontWeight: 700,
                  '& .MuiListItemIcon-root': { color: '#fff' },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  color: 'rgba(255,255,255,0.5)',
                  minWidth: mini ? 0 : 36,
                  justifyContent: 'center',
                }}
              >
                <Icon sx={{ fontSize: 20 }} />
              </ListItemIcon>
              {!mini && (
                <ListItemText
                  primary={label}
                  slotProps={{ primary: { sx: { fontSize: '0.875rem', fontWeight: 'inherit' } } }}
                />
              )}
            </ListItemButton>
          );

          return mini ? (
            <Tooltip key={to} title={label} placement={tooltipSide}>
              {button}
            </Tooltip>
          ) : (
            button
          );
        })}
      </List>

      {isDesktop && mini && (
        <Box sx={{ display: 'flex', justifyContent: 'center', pb: 1 }}>
          <Tooltip title={ar.shell.expandSidebar}>
            <IconButton
              size="small"
              onClick={toggleCollapsed}
              aria-label={ar.shell.expandSidebar}
              sx={{ color: 'rgba(255,255,255,0.6)' }}
            >
              <CollapseIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />

      <Box
        sx={{
          px: mini ? 1 : 2,
          py: 2,
          display: 'flex',
          flexDirection: mini ? 'column' : 'row',
          alignItems: 'center',
          gap: mini ? 1 : 1.5,
        }}
      >
        <Tooltip title={user?.fullName ?? ''} placement={tooltipSide} disableHoverListener={!mini}>
          <MuiAvatar
            sx={{
              width: 36,
              height: 36,
              fontSize: '0.85rem',
              bgcolor: 'rgba(255,255,255,0.15)',
              color: '#fff',
            }}
          >
            {initials}
          </MuiAvatar>
        </Tooltip>

        {!mini && (
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="body2"
              sx={{ color: '#fff', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {user?.fullName}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: 'rgba(255,255,255,0.5)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                display: 'block',
              }}
            >
              {user?.email}
            </Typography>
          </Box>
        )}

        <Stack direction={mini ? 'column' : 'row'} spacing={0.5} sx={{ alignItems: 'center' }}>
          <Tooltip title={getLocale() === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}>
            <IconButton
              size="small"
              onClick={() => setLocale(getLocale() === 'ar' ? 'en' : 'ar')}
              sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', fontWeight: 700 }}
            >
              {getLocale() === 'ar' ? 'EN' : 'AR'}
            </IconButton>
          </Tooltip>

          <Tooltip title={`Theme: ${mode}`}>
            <IconButton size="small" onClick={cycleTheme} sx={{ color: 'rgba(255,255,255,0.6)' }}>
              <ThemeIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title={ar.shell.logOut}>
            <IconButton size="small" onClick={doLogout} sx={{ color: 'rgba(255,255,255,0.6)' }}>
              <Icons.LogOut sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {isDesktop && (
        <Drawer
          variant="permanent"
          sx={{
            width: drawerWidth,
            flexShrink: 0,
            transition: drawerTransition,
            '& .MuiDrawer-paper': {
              ...drawerPaperSx,
              borderRight: 'none',
              borderLeft: 'none',
            },
          }}
        >
          {drawerContent(collapsed)}
        </Drawer>
      )}

      {!isDesktop && (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{ '& .MuiDrawer-paper': { ...drawerPaperSx, width: DRAWER_WIDTH } }}
        >
          {drawerContent(false)}
        </Drawer>
      )}

      <Box component="main" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh', overflow: 'auto' }}>
        {!isDesktop && (
          <AppBar position="sticky" sx={{ bgcolor: sidebarBg, color: '#fff' }}>
            <Toolbar sx={{ gap: 1.5 }}>
              <IconButton color="inherit" edge="start" onClick={handleDrawerToggle} aria-label={ar.shell.openMenu}>
                <Icons.Menu />
              </IconButton>
              <Box component="img" src={shamUrl} alt="" sx={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{ar.appName}</Typography>
            </Toolbar>
          </AppBar>
        )}
        <Box sx={{ flex: 1, p: { xs: 2, sm: 3 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
