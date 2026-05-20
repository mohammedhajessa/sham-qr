import { apiFetch } from './client.js';
import type { TrendPoint } from '../../components/AttendanceTrendChart.js';

export interface OverviewStats {
  totalUsers: number;
  totalTeachers: number;
  totalStudents: number;
  totalClassrooms: number;
  totalGroups: number;
  sessionsToday: number;
  activeSessions: number;
  avgAttendancePct: number;
}

export interface AuditEntry {
  id: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  resource: string | null;
  metadata: unknown;
  requestId: string | null;
  createdAt: string;
}

export const getOverview = () => apiFetch<OverviewStats>('/admin/stats/overview');

export const getAttendanceTrend = (days = 14) =>
  apiFetch<TrendPoint[]>(`/admin/stats/attendance-trend?days=${days}`);

export const listAudit = (limit = 20, action?: string) => {
  const p = new URLSearchParams({ limit: String(limit) });
  if (action) p.set('action', action);
  return apiFetch<AuditEntry[]>(`/admin/audit?${p}`);
};
