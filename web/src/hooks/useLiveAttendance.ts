import { useEffect, useState } from 'react';
import { sseUrl } from '../lib/api/client.js';
import type { AttendanceRow, RejectedAttempt } from '../lib/api/types.js';

export interface LiveAttendanceState {
  records: AttendanceRow[];
  rejected: RejectedAttempt[];
  ended: boolean;
  connected: boolean;
  error: string | null;
}

export function useLiveAttendance(
  sessionId: string | undefined,
  enabled: boolean,
): LiveAttendanceState {
  const [state, setState] = useState<LiveAttendanceState>({
    records: [],
    rejected: [],
    ended: false,
    connected: false,
    error: null,
  });

  useEffect(() => {
    if (!sessionId || !enabled) return;
    const es = new EventSource(sseUrl(`/sessions/${sessionId}/live`));
    es.addEventListener('open', () => {
      setState((s) => ({ ...s, connected: true, error: null }));
    });
    es.addEventListener('snapshot', (e) => {
      const rows = JSON.parse((e as MessageEvent).data) as AttendanceRow[];
      setState((s) => ({ ...s, records: rows }));
    });
    es.addEventListener('attendance', (e) => {
      const msg = JSON.parse((e as MessageEvent).data) as {
        type: 'attendance';
        record: AttendanceRow;
      };
      setState((s) => {
        const idx = s.records.findIndex((r) => r.studentId === msg.record.studentId);
        const next = idx >= 0 ? [...s.records] : [...s.records, msg.record];
        if (idx >= 0) next[idx] = msg.record;
        return { ...s, records: next };
      });
    });
    es.addEventListener('rejected', (e) => {
      const msg = JSON.parse((e as MessageEvent).data) as {
        type: 'rejected';
        rejection: RejectedAttempt;
      };
      setState((s) => ({ ...s, rejected: [msg.rejection, ...s.rejected].slice(0, 50) }));
    });
    es.addEventListener('ended', () => {
      setState((s) => ({ ...s, ended: true }));
    });
    es.addEventListener('error', () => {
      setState((s) => ({ ...s, connected: false, error: 'SSE connection lost' }));
    });
    return () => es.close();
  }, [sessionId, enabled]);

  return state;
}
