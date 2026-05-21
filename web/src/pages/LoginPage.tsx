import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../lib/api/auth.js';
import { authActions } from '../store/authSlice.js';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { ApiError } from '../lib/api/client.js';
import { useTheme as useAppTheme } from '../hooks/useTheme.js';
import { useTheme } from '@mui/material/styles';
import * as Icons from '../components/Icons.js';
import shamUrl from '../assets/sham.jpg';
import ar from '../lib/ar.js';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import MuiAvatar from '@mui/material/Avatar';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';

const THEME_OPTIONS = [
  { mode: 'light'  as const, Icon: Icons.Sun,     label: 'Light'  },
  { mode: 'dark'   as const, Icon: Icons.Moon,    label: 'Dark'   },
  { mode: 'system' as const, Icon: Icons.Monitor, label: 'System' },
];

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const status = useAppSelector((s) => s.auth.status);
  const [email, setEmail] = useState('altawel@university.edu');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);
  const { mode, change } = useAppTheme();
  const theme = useTheme();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    dispatch(authActions.loading());
    try {
      const res = await login(email, password);
      dispatch(authActions.authed(res));
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Login failed';
      setError(msg);
      dispatch(authActions.failed(msg));
    }
  };

  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        background: isDark
          ? 'linear-gradient(135deg, #0d1f3d 0%, #0a3d3b 100%)'
          : 'linear-gradient(135deg, #1B3F7A 0%, #0EA5A0 100%)',
        p: 2,
      }}
    >
      {/* Theme switcher — top end (mirrors with RTL/LTR) */}
      <ToggleButtonGroup
        value={mode}
        exclusive
        onChange={(_e, val) => val && change(val)}
        size="small"
        sx={{
          position: 'absolute',
          top: 20,
          insetInlineEnd: 20,
          bgcolor: 'rgba(255,255,255,0.12)',
          backdropFilter: 'blur(8px)',
          borderRadius: 999,
          '& .MuiToggleButton-root': {
            border: 'none',
            borderRadius: '999px !important',
            width: 36,
            height: 36,
            color: 'rgba(255,255,255,0.75)',
            transition: 'background 150ms, color 150ms',
            '&.Mui-selected': {
              bgcolor: 'rgba(255,255,255,0.9)',
              color: '#1B3F7A',
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.95)',
              },
            },
            '&:hover': {
              bgcolor: 'rgba(255,255,255,0.18)',
            },
          },
        }}
      >
        {THEME_OPTIONS.map(({ mode: m, Icon, label }) => (
          <ToggleButton key={m} value={m} aria-label={`${label} theme`}>
            <Icon sx={{ fontSize: 16 }} />
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {/* Login card */}
      <Card
        component="form"
        onSubmit={submit}
        sx={{
          width: '100%',
          maxWidth: 420,
          borderRadius: '24px',
          bgcolor: 'background.paper',
          boxShadow: isDark
            ? '0 8px 40px rgba(0,0,0,0.5)'
            : '0 8px 40px rgba(0,0,0,0.25)',
          border: isDark
            ? '1px solid rgba(255,255,255,0.06)'
            : 'none',
        }}
      >
        <CardContent sx={{ p: '40px !important' }}>
          {/* Logo + branding */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
            <MuiAvatar
              src={shamUrl}
              alt="Sham University"
              sx={{
                width: 88,
                height: 88,
                mb: 2,
                border: `3px solid ${theme.palette.primary.main}`,
                boxShadow: `0 0 0 4px ${isDark ? 'rgba(14,165,160,0.15)' : 'rgba(27,63,122,0.10)'}`,
              }}
            />
            <Typography
              variant="h2"
              sx={{
                color: 'text.primary',
                fontWeight: 700,
                textAlign: 'center',
                mb: 0.5,
              }}
            >
              {ar.appName}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'text.secondary',
                textAlign: 'center',
                letterSpacing: '0.3px',
              }}
            >
              جامعة الشام العالمية
            </Typography>
          </Box>

          {/* Email field */}
          <TextField
            label={ar.login.email}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
            sx={{ mb: 2 }}
          />

          {/* Password field */}
          <TextField
            label={ar.login.password}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
            sx={{ mb: 3 }}
          />

          {/* Submit button */}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={status === 'loading'}
            sx={{
              minHeight: 48,
              fontSize: '0.95rem',
              mb: 2,
            }}
          >
            {status === 'loading' ? (
              <CircularProgress size={22} color="inherit" sx={{ marginInlineEnd: 1 }} />
            ) : null}
            {status === 'loading' ? ar.login.submitting : ar.login.submit}
          </Button>

          {/* Error */}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {/* Demo hint */}
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              textAlign: 'center',
              color: 'text.secondary',
              mt: 1,
              lineHeight: 1.6,
            }}
          >
            حساب المدرّس التجريبي: altawel@university.edu · password123
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
