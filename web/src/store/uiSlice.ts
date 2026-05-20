import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  tone: ToastTone;
  message: string;
}

interface UiState {
  toasts: Toast[];
}

const initialState: UiState = { toasts: [] };

const slice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toastAdded(state, action: PayloadAction<Toast>) {
      state.toasts.push(action.payload);
    },
    toastRemoved(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const uiActions = slice.actions;
export default slice.reducer;
