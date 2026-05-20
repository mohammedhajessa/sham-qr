import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { uiActions } from '../store/uiSlice.js';

export default function ToastStack() {
  const toasts = useAppSelector((s) => s.ui.toasts);
  const dispatch = useAppDispatch();
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.tone}`}>
          <span>{t.message}</span>
          <button
            className="toast-close"
            aria-label="Dismiss"
            onClick={() => dispatch(uiActions.toastRemoved(t.id))}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
