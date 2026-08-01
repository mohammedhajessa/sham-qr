import { ApiError, apiFetch, apiUrl, getAccessToken } from './client.js';
import type { Classroom, TeacherGroup } from './types.js';

export interface AttendancePreviewRow {
  sessionId: string;
  groupName: string;
  classroomName: string;
  date: string;
  universityNumber: string;
  studentName: string;
  status: string;
  score: number;
  qrValid: boolean;
  soundValid: boolean;
}

export interface AttendancePreviewResponse {
  summary: {
    sessions: number;
    records: number;
    present: number;
    flagged: number;
    absent: number;
  };
  rows: AttendancePreviewRow[];
  capped: boolean;
}

export interface DownloadedReport {
  blob: Blob;
  fileName: string;
}

export function listMyGroups(): Promise<TeacherGroup[]> {
  return apiFetch<TeacherGroup[]>('/teacher/groups');
}

export function listClassrooms(): Promise<Classroom[]> {
  return apiFetch<Classroom[]>('/teacher/classrooms');
}

export function getAttendanceReportPreview(groupId?: string): Promise<AttendancePreviewResponse> {
  const params = new URLSearchParams();
  if (groupId) params.set('groupId', groupId);
  const path = `/teacher/reports/attendance/preview${params.toString() ? `?${params.toString()}` : ''}`;
  return apiFetch<AttendancePreviewResponse>(path);
}

function getDownloadNameFromHeader(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);
  const plainMatch = headerValue.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] ?? null;
}

export async function exportGroupsAttendanceReport(groupId?: string): Promise<DownloadedReport> {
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
  return {
    blob: await res.blob(),
    fileName: getDownloadNameFromHeader(res.headers.get('content-disposition')) ?? 'attendance.xlsx',
  };
}
