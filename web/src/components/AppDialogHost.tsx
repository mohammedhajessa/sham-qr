import { useEffect, useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { setAppDialogListener, type AppDialogMode } from '../lib/appDialog.js';
import { Btn } from './ui.js';
import * as Icons from './Icons.js';
import ar from '../lib/ar.js';

interface DialogView {
  mode: AppDialogMode;
  message: string;
  title?: string;
  resolve: (value: boolean) => void;
}

export default function AppDialogHost() {
  const [view, setView] = useState<DialogView | null>(null);

  useEffect(() => {
    setAppDialogListener((state) => {
      if (!state) {
        setView(null);
        return;
      }
      setView({
        mode: state.mode,
        message: state.message,
        title: state.title,
        resolve: state.resolve,
      });
    });
    return () => setAppDialogListener(null);
  }, []);

  const close = (result: boolean) => {
    view?.resolve(result);
    setView(null);
  };

  const open = view !== null;
  const isConfirm = view?.mode === 'confirm';

  return (
    <Dialog
      open={open}
      onClose={() => close(false)}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: '28px',
            maxWidth: 400,
          },
        },
      }}
    >
      {view && (
        <>
          <DialogTitle
            component="div"
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 1.5,
              pt: 2.5,
              px: 2.5,
              pb: view.title ? 1 : 0.5,
            }}
          >
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: isConfirm ? 'warning.light' : 'success.light',
                color: isConfirm ? 'warning.dark' : 'success.dark',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isConfirm ? (
                <Icons.AlertTriangle sx={{ fontSize: 22 }} />
              ) : (
                <Icons.CheckCircle sx={{ fontSize: 22 }} />
              )}
            </Box>
            {view.title && (
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.4, pt: 0.5 }}>
                {view.title}
              </Typography>
            )}
          </DialogTitle>
          <DialogContent sx={{ px: 2.5, pt: 0, pb: 1 }}>
            <Typography variant="body1" sx={{ lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
              {view.message}
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 2.5, pb: 2.5, pt: 1, gap: 1, flexDirection: 'row' }}>
            {isConfirm && (
              <Btn variant="secondary" onClick={() => close(false)} sx={{ minWidth: 100 }}>
                {ar.cancel}
              </Btn>
            )}
            <Btn variant="primary" onClick={() => close(true)} sx={{ minWidth: 100 }} autoFocus>
              {isConfirm ? ar.confirm : ar.dialogOk}
            </Btn>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
