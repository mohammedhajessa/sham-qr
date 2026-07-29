import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import { useTheme } from '@mui/material/styles';
import { useAppDispatch, useAppSelector } from '../../store/hooks.js';
import { uiActions } from '../../store/uiSlice.js';

const severityMap: Record<string, 'success' | 'error' | 'info'> = {
  success: 'success',
  error: 'error',
  info: 'info',
};

export default function ToastStack() {
  const theme = useTheme();
  const toasts = useAppSelector((s) => s.ui.toasts);
  const dispatch = useAppDispatch();

  const current = toasts[0];
  if (!current) return null;

  const horizontal = theme.direction === 'rtl' ? 'left' : 'right';

  return (
    <Snackbar
      open
      anchorOrigin={{ vertical: 'top', horizontal }}
      onClose={() => dispatch(uiActions.toastRemoved(current.id))}
      autoHideDuration={3500}
    >
      <Alert
        severity={severityMap[current.tone] ?? 'info'}
        variant="filled"
        onClose={() => dispatch(uiActions.toastRemoved(current.id))}
        sx={{ minWidth: 260, borderRadius: 2 }}
      >
        {current.message}
      </Alert>
    </Snackbar>
  );
}
