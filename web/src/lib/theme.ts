export type ThemeMode = 'light' | 'dark' | 'system';
const KEY = 'sa-theme';

export function initTheme(): void {
  const saved = (localStorage.getItem(KEY) ?? 'light') as ThemeMode;
  applyTheme(saved);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getTheme() === 'system') applyTheme('system');
  });
}

export function getTheme(): ThemeMode {
  return (localStorage.getItem(KEY) ?? 'light') as ThemeMode;
}

export function setTheme(mode: ThemeMode): void {
  localStorage.setItem(KEY, mode);
  applyTheme(mode);
  window.dispatchEvent(new CustomEvent('sa-theme-change', { detail: mode }));
}

function applyTheme(mode: ThemeMode): void {
  const dark =
    mode === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : mode === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
