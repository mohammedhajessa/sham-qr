import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { User } from '../lib/api/types.js';
import { setAccessToken } from '../lib/api/client.js';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  status: 'idle' | 'loading' | 'authed' | 'error';
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  status: 'idle',
  error: null,
};

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loading(state) {
      state.status = 'loading';
      state.error = null;
    },
    authed(state, action: PayloadAction<{ user: User; accessToken: string }>) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.status = 'authed';
      state.error = null;
      setAccessToken(action.payload.accessToken);
    },
    failed(state, action: PayloadAction<string>) {
      state.status = 'error';
      state.error = action.payload;
    },
    cleared(state) {
      state.user = null;
      state.accessToken = null;
      state.status = 'idle';
      state.error = null;
      setAccessToken(null);
    },
  },
});

export const authActions = slice.actions;
export default slice.reducer;
