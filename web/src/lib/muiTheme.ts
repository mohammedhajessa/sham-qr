import { createTheme, type Theme, type ThemeOptions } from '@mui/material/styles';

/* ── Brand seeds from SmartAttend logo ── */
// Primary: navy #1B3F7A  Secondary: teal #0EA5A0  Tertiary: sand #A0825A

const FONT_DISPLAY = "'Cairo', 'Roboto', sans-serif";
const FONT_MONO    = "'IBM Plex Mono', 'Roboto Mono', monospace";

const shape = { borderRadius: 12 };

const typography = {
  fontFamily: FONT_DISPLAY,
  h1:       { fontWeight: 700, fontSize: '1.75rem', lineHeight: 1.3 },
  h2:       { fontWeight: 700, fontSize: '1.4rem',  lineHeight: 1.35 },
  h3:       { fontWeight: 600, fontSize: '1.2rem',  lineHeight: 1.4 },
  h4:       { fontWeight: 600, fontSize: '1.05rem', lineHeight: 1.4 },
  h5:       { fontWeight: 600, fontSize: '0.95rem', lineHeight: 1.45 },
  h6:       { fontWeight: 600, fontSize: '0.875rem',lineHeight: 1.5 },
  subtitle1:{ fontWeight: 500, fontSize: '0.95rem', lineHeight: 1.5 },
  subtitle2:{ fontWeight: 500, fontSize: '0.85rem', lineHeight: 1.5 },
  body1:    { fontSize: '0.9rem',  lineHeight: 1.6 },
  body2:    { fontSize: '0.825rem',lineHeight: 1.55 },
  caption:  { fontSize: '0.75rem', lineHeight: 1.5 },
  overline: { fontSize: '0.7rem',  lineHeight: 1.5, letterSpacing: '0.08em', textTransform: 'uppercase' as const },
  button:   { fontWeight: 600, fontSize: '0.85rem', textTransform: 'none' as const },
};

function componentOverrides(mode: 'light' | 'dark', direction: 'rtl' | 'ltr'): ThemeOptions['components'] {
  const snackHorizontal = direction === 'rtl' ? 'left' : 'right';
  return {
    MuiCssBaseline: {
      styleOverrides: {
        ':root': { colorScheme: mode },
        body: { fontFamily: FONT_DISPLAY },
        'code, pre, .mono': { fontFamily: FONT_MONO },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 9999, minHeight: 40, padding: '10px 24px', fontWeight: 600 },
        sizeSmall: { minHeight: 32, padding: '6px 16px' },
        sizeLarge: { minHeight: 48, padding: '12px 32px' },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { borderRadius: 16, border: 'none' },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 16,
          '&.MuiDrawer-paper': { borderRadius: 0 },
        },
      },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 28 } },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          /* MUI zeroes top padding when a DialogTitle precedes content */
          '.MuiDialogTitle-root + &': { paddingTop: 20 },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600, borderRadius: 8 } },
    },
    MuiTextField: {
      defaultProps: { variant: 'outlined', size: 'small', fullWidth: true },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { border: 'none', borderRadius: 0 },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'inherit' },
      styleOverrides: {
        root: { borderRadius: 0 },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 600, fontSize: '0.75rem', letterSpacing: '0.04em', textTransform: 'uppercase' as const },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:last-child td': { borderBottom: 'none' },
        },
      },
    },
    MuiFab: {
      defaultProps: { size: 'medium' },
      styleOverrides: {
        root: { borderRadius: 16, textTransform: 'none' as const },
      },
    },
    MuiSnackbar: {
      defaultProps: {
        anchorOrigin: { vertical: 'top', horizontal: snackHorizontal },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { borderRadius: 8, fontSize: '0.75rem' },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          height: 4,
          backgroundColor: 'rgba(27, 63, 122, 0.15)',
        },
        bar: {
          borderRadius: 4,
        },
        colorPrimary: {
          backgroundColor: '#1B3F7A',
        },
        colorSecondary: {
          backgroundColor: '#1B3F7A',
        },
      },
    },
    MuiStepper: {
      styleOverrides: {
        root: { padding: '16px 0' },
      },
    },
  };
}

const lightPalette: ThemeOptions['palette'] = {
  mode: 'light',
  primary:    { main: '#1B3F7A', light: '#4A6BA8', dark: '#122B56', contrastText: '#FFFFFF' },
  secondary:  { main: '#0EA5A0', light: '#3FBFBB', dark: '#087370', contrastText: '#FFFFFF' },
  error:      { main: '#B3261E', light: '#F2B8B5', dark: '#8C1D18', contrastText: '#FFFFFF' },
  warning:    { main: '#D97706', light: '#FEF3C7', dark: '#78350F', contrastText: '#FFFFFF' },
  success:    { main: '#16A34A', light: '#DCFCE7', dark: '#14532D', contrastText: '#FFFFFF' },
  info:       { main: '#0EA5A0', light: '#E3F7F6', dark: '#087370', contrastText: '#FFFFFF' },
  background: { default: '#F8FAFC', paper: '#FFFFFF' },
  text:       { primary: '#1E293B', secondary: '#64748B' },
  divider:    '#E2E8F0',
};

const darkPalette: ThemeOptions['palette'] = {
  mode: 'dark',
  primary:    { main: '#93B4E4', light: '#B8D0F0', dark: '#1B3F7A', contrastText: '#0F1D32' },
  secondary:  { main: '#6DD5D2', light: '#A8E9E7', dark: '#0EA5A0', contrastText: '#0A2F2E' },
  error:      { main: '#F2B8B5', light: '#F9DEDC', dark: '#601410', contrastText: '#601410' },
  warning:    { main: '#FCD34D', light: '#FEF3C7', dark: '#78350F', contrastText: '#0F172A' },
  success:    { main: '#6EE7B7', light: '#DCFCE7', dark: '#14532D', contrastText: '#0F172A' },
  info:       { main: '#6DD5D2', light: '#A8E9E7', dark: '#087370', contrastText: '#0F172A' },
  background: { default: '#0F172A', paper: '#1E293B' },
  text:       { primary: '#F1F5F9', secondary: '#94A3B8' },
  divider:    '#334155',
};

/** Build theme for palette mode + document reading direction (ar → rtl, en → ltr). */
export function buildAppTheme(
  paletteMode: 'light' | 'dark',
  direction: 'rtl' | 'ltr',
): Theme {
  return createTheme({
    direction,
    shape,
    typography,
    palette: paletteMode === 'dark' ? darkPalette : lightPalette,
    components: componentOverrides(paletteMode, direction),
  });
}

/** @deprecated Use buildAppTheme('light', 'rtl') — kept for any stale imports */
export const lightTheme = buildAppTheme('light', 'rtl');
/** @deprecated Use buildAppTheme('dark', 'rtl') */
export const darkTheme = buildAppTheme('dark', 'rtl');
