export type AppDialogMode = 'alert' | 'confirm';

export interface AppDialogRequest {
  mode: AppDialogMode;
  message: string;
  title?: string;
}

type Resolver = (value: boolean) => void;

interface OpenState extends AppDialogRequest {
  resolve: Resolver;
}

type Listener = (state: OpenState | null) => void;

let listener: Listener | null = null;

export function setAppDialogListener(fn: Listener | null) {
  listener = fn;
}

function openDialog(req: AppDialogRequest): Promise<boolean> {
  return new Promise((resolve) => {
    listener?.({ ...req, resolve });
  });
}

/** M3 dialog — replaces window.alert */
export function appAlert(message: string, title?: string): Promise<void> {
  return openDialog({ mode: 'alert', message, title }).then(() => undefined);
}

/** M3 dialog — replaces window.confirm */
export function appConfirm(message: string, title?: string): Promise<boolean> {
  return openDialog({ mode: 'confirm', message, title });
}
