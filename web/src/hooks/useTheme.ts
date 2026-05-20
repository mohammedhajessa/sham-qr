import { useCallback, useEffect, useState } from 'react';
import { getTheme, setTheme, type ThemeMode } from '../lib/theme';

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(getTheme);

  useEffect(() => {
    const handler = (e: Event) => setMode((e as CustomEvent<ThemeMode>).detail);
    window.addEventListener('sa-theme-change', handler);
    return () => window.removeEventListener('sa-theme-change', handler);
  }, []);

  const change = useCallback((m: ThemeMode) => {
    setTheme(m);
    setMode(m);
  }, []);

  return { mode, change };
}
