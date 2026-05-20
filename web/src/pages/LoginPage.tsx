import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../lib/api/auth.js';
import { authActions } from '../store/authSlice.js';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { ApiError } from '../lib/api/client.js';
import { Btn } from '../components/ui.js';
import { useTheme } from '../hooks/useTheme.js';
import * as Icons from '../components/Icons.js';
import shamUrl from '../assets/sham.jpg';
import ar from '../lib/ar.js';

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
  const { mode, change } = useTheme();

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

  return (
    <div className="login-screen">
      {/* Theme switcher — top right */}
      <div style={{
        position: 'absolute', top: 20, right: 20,
        display: 'flex', gap: 4,
        background: 'rgba(255,255,255,0.15)',
        borderRadius: 999, padding: 4,
        backdropFilter: 'blur(8px)',
      }}>
        {THEME_OPTIONS.map(({ mode: m, Icon, label }) => (
          <button
            key={m}
            onClick={() => change(m)}
            title={label}
            aria-label={`${label} theme`}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 34, height: 34, borderRadius: 999, border: 'none',
              cursor: 'pointer',
              background: mode === m ? 'rgba(255,255,255,0.9)' : 'transparent',
              color: mode === m ? '#1B3A5C' : 'rgba(255,255,255,0.8)',
              transition: 'background 150ms, color 150ms',
            }}
          >
            <Icon size={15} />
          </button>
        ))}
      </div>

      <form className="login-card" onSubmit={submit}>
        {/* Logo */}
        <div className="login-logo-wrap">
          <div className="login-logo-ring">
            <div className="login-logo-inner">
              <img src={shamUrl} alt="Sham University" />
            </div>
          </div>
          <div className="login-inst">{ar.appName}</div>
          <div className="login-univ">جامعة الشام العالمية</div>
        </div>

        <div className="form-field">
          <label className="form-label">{ar.login.email}</label>
          <input
            type="email"
            className="form-input"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="form-field" style={{ marginBottom: 20 }}>
          <label className="form-label">{ar.login.password}</label>
          <input
            type="password"
            className="form-input"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <Btn type="submit" variant="primary" full disabled={status === 'loading'}>
          {status === 'loading' ? ar.login.submitting : ar.login.submit}
        </Btn>
        {error && <p className="form-error">{error}</p>}
        <p className="login-hint">
          حساب المدرّس التجريبي: altawel@university.edu · password123
        </p>
      </form>
    </div>
  );
}
