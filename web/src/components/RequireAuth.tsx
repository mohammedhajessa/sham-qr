import { useEffect, useSyncExternalStore, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { authActions } from '../store/authSlice.js';
import { refresh } from '../lib/api/auth.js';
import { ApiError } from '../lib/api/client.js';
import type { Role } from '../lib/api/types.js';
import { getLocale } from '../lib/ar.js';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

interface Props {
  roles?: Role[];
  children: React.ReactNode;
}

export default function RequireAuth({ roles, children }: Props) {
  const auth = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();
  const location = useLocation();
  const [checked, setChecked] = useState(auth.status === 'authed');

  useSyncExternalStore(
    (cb) => { window.addEventListener('localechange', cb); return () => window.removeEventListener('localechange', cb); },
    () => getLocale(),
  );

  useEffect(() => {
    if (auth.status === 'authed') {
      setChecked(true);
      return;
    }
    refresh()
      .then((r) => dispatch(authActions.authed(r)))
      .catch((err) => {
        if (!(err instanceof ApiError) || err.status !== 401) {
          console.warn('refresh failed', err);
        }
      })
      .finally(() => setChecked(true));
  }, [auth.status, dispatch]);

  if (!checked) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (auth.status !== 'authed' || !auth.user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(auth.user.role)) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <Typography color="error">غير مصرح لك بالدخول إلى هذه المنطقة.</Typography>
      </Box>
    );
  }

  return <>{children}</>;
}
