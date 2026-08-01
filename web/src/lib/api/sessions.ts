import { apiFetch } from './client.js';
import type {
  AttendanceRow,
  CreatedSession,
  SessionDetail,
  SessionListItem,
  SessionState,
} from './types.js';

export function listSessions(): Promise<SessionListItem[]> {
  return apiFetch<SessionListItem[]>('/sessions');
}

export function getSession(id: string): Promise<SessionDetail> {
  return apiFetch<SessionDetail>(`/sessions/${id}`);
}

export function createSession(body: {
  groupId: string;
  classroomId: string;
}): Promise<CreatedSession> {
  return apiFetch<CreatedSession>('/sessions', { method: 'POST', body });
}

export function activateSession(id: string): Promise<{ state: SessionState }> {
  return apiFetch<{ state: SessionState }>(`/sessions/${id}/activate`, { method: 'POST' });
}

export function endSession(id: string): Promise<{ state: SessionState; absentMarked: number }> {
  return apiFetch<{ state: SessionState; absentMarked: number }>(
    `/sessions/${id}/end`,
    { method: 'POST' },
  );
}

export function updateAttendanceStatus(
  sessionId: string,
  recordId: string,
  status: 'PRESENT' | 'FLAGGED' | 'ABSENT',
  reason?: string,
): Promise<AttendanceRow> {
  return apiFetch<AttendanceRow>(`/sessions/${sessionId}/records/${recordId}/status`, {
    method: 'PATCH',
    body: { status, reason },
  });
}
