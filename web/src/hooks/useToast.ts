import { useCallback } from 'react';
import { useAppDispatch } from '../store/hooks.js';
import { uiActions, type ToastTone } from '../store/uiSlice.js';

const DEFAULT_DURATION_MS = 3500;

export function useToast() {
  const dispatch = useAppDispatch();

  return useCallback(
    (message: string, tone: ToastTone = 'info', durationMs: number = DEFAULT_DURATION_MS) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      dispatch(uiActions.toastAdded({ id, tone, message }));
      setTimeout(() => dispatch(uiActions.toastRemoved(id)), durationMs);
    },
    [dispatch],
  );
}
