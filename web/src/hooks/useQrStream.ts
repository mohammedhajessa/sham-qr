import { useEffect, useState } from 'react';
import { sseUrl } from '../lib/api/client.js';
import type { QrTokenEvent } from '../lib/api/types.js';

export interface QrStreamState {
  token: QrTokenEvent | null;
  connected: boolean;
  error: string | null;
}

export function useQrStream(sessionId: string | undefined, enabled: boolean): QrStreamState {
  const [state, setState] = useState<QrStreamState>({
    token: null,
    connected: false,
    error: null,
  });

  useEffect(() => {
    if (!sessionId || !enabled) {
      setState({ token: null, connected: false, error: null });
      return;
    }
    const es = new EventSource(sseUrl(`/sessions/${sessionId}/qr-stream`));
    es.addEventListener('open', () => {
      setState((s) => ({ ...s, connected: true, error: null }));
    });
    es.addEventListener('token', (e) => {
      try {
        const payload = JSON.parse((e as MessageEvent).data) as QrTokenEvent;
        setState((s) => ({ ...s, token: payload }));
      } catch (err) {
        console.error('qr-stream parse', err);
      }
    });
    es.addEventListener('error', () => {
      setState((s) => ({ ...s, connected: false, error: 'SSE connection lost' }));
    });
    return () => es.close();
  }, [sessionId, enabled]);

  return state;
}
