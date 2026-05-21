import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { prefixer } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import { store } from './store/index.js';
import { router } from './router.js';
import { setUnauthorizedHandler } from './lib/api/client.js';
import { authActions } from './store/authSlice.js';
import ToastStack from './components/Toast.js';
import DateLocalization from './components/m3/DateLocalization.js';
import AppDialogHost from './components/AppDialogHost.js';
import { buildAppTheme } from './lib/muiTheme.js';
import { initTheme, getTheme, type ThemeMode } from './lib/theme.js';
import { getLocale } from './lib/ar.js';
import './styles.css';

const cacheRtl = createCache({
  key: 'muirtl',
  stylisPlugins: [prefixer, rtlPlugin],
});
const cacheLtr = createCache({
  key: 'muiltr',
  stylisPlugins: [prefixer],
});

function subscribeLocale(cb: () => void) {
  window.addEventListener('localechange', cb);
  return () => window.removeEventListener('localechange', cb);
}

initTheme();

const initialLocale = getLocale();
document.documentElement.lang = initialLocale;
document.documentElement.dir = initialLocale === 'ar' ? 'rtl' : 'ltr';

setUnauthorizedHandler(() => {
  store.dispatch(authActions.cleared());
});

function resolveMode(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return mode;
}

function AppRoot() {
  const locale = React.useSyncExternalStore(subscribeLocale, getLocale, () => 'ar' as const);
  const [themeMode, setThemeMode] = React.useState<ThemeMode>(getTheme);

  React.useEffect(() => {
    const onTheme = (e: Event) => setThemeMode((e as CustomEvent<ThemeMode>).detail);
    window.addEventListener('sa-theme-change', onTheme);
    return () => window.removeEventListener('sa-theme-change', onTheme);
  }, []);

  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => { if (getTheme() === 'system') setThemeMode(getTheme()); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolved = resolveMode(themeMode);
  const direction = locale === 'ar' ? 'rtl' : 'ltr';
  const muiTheme = React.useMemo(
    () => buildAppTheme(resolved, direction),
    [resolved, direction],
  );
  const cache = locale === 'ar' ? cacheRtl : cacheLtr;

  return (
    <CacheProvider value={cache} key={locale}>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        <DateLocalization key={locale}>
          <Provider store={store}>
            <RouterProvider router={router} />
            <ToastStack />
            <AppDialogHost />
          </Provider>
        </DateLocalization>
      </ThemeProvider>
    </CacheProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<AppRoot />);
