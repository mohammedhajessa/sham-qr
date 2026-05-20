import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import { store } from './store/index.js';
import { router } from './router.js';
import { setUnauthorizedHandler } from './lib/api/client.js';
import { authActions } from './store/authSlice.js';
import ToastStack from './components/Toast.js';
import './styles.css';
import { initTheme } from './lib/theme.js';
import { getLocale } from './lib/ar.js';

initTheme();

const initialLocale = getLocale();
document.documentElement.lang = initialLocale;
document.documentElement.dir = initialLocale === 'ar' ? 'rtl' : 'ltr';

setUnauthorizedHandler(() => {
  store.dispatch(authActions.cleared());
});

function AppRoot() {
  // local state to force a re-render when locale changes
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const onLocale = () => setTick((t) => t + 1);
    window.addEventListener('localechange', onLocale);
    return () => window.removeEventListener('localechange', onLocale);
  }, []);

  return (
    <React.StrictMode>
      <Provider store={store}>
        <RouterProvider router={router} />
        <ToastStack />
      </Provider>
    </React.StrictMode>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<AppRoot />);
