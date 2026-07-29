import { ApiError, apiFetch, apiUrl, getAccessToken } from './client.js';
import type { Classroom, TeacherGroup } from './types.js';

export function listMyGroups(): Promise<TeacherGroup[]> {
  return apiFetch<TeacherGroup[]>('/teacher/groups');
}

export function listClassrooms(): Promise<Classroom[]> {
  return apiFetch<Classroom[]>('/teacher/classrooms');
}

export async function exportGroupsAttendanceReport(groupId?: string): Promise<Blob> {
  const token = getAccessToken();
  const params = new URLSearchParams();
  if (groupId) params.set('groupId', groupId);
  const path = `/teacher/reports/attendance.xlsx${params.toString() ? `?${params.toString()}` : ''}`;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(apiUrl(path), {
    method: 'GET',
    credentials: 'include',
    headers,
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    let code = 'HttpError';
    try {
      const payload = (await res.json()) as { error?: string; message?: string };
      code = payload.error || code;
      message = payload.message || message;
    } catch {
      // ignore parse errors
    }
    throw new ApiError(res.status, code, message);
  }
  return res.blob();
}
