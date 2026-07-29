// Shared response shapes between backend and web.

export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export type ClassroomStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';

export interface Classroom {
  id: string;
  name: string;
  code?: string | null;
  building?: string | null;
  capacity: number;
  status: ClassroomStatus;
  latitude?: number | null;
  longitude?: number | null;
  radiusMeters?: number | null;
}

export interface GroupScheduleSlot {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

export interface TeacherGroup {
  id: string;
  name: string;
  teacherId: string;
  courseId?: string | null;
  groupType?: string | null;
  groupNumber?: string | null;
  createdAt: string;
  course?: { id: string; code: string; name: string } | null;
  schedules?: GroupScheduleSlot[];
  _count: { students: number; sessions?: number };
}

export type SessionState = 'CREATED' | 'ACTIVE' | 'ENDED';

export interface SessionListItem {
  id: string;
  groupId: string;
  classroomId: string;
  state: SessionState;
  startAt: string;
  endAt: string | null;
  group: { id: string; name: string };
  classroom: { id: string; name: string };
  _count: { records: number };
}

export interface SessionDetail extends Omit<SessionListItem, '_count'> {
  secret: string;
  records: AttendanceRow[];
}

export interface CreatedSession {
  id: string;
  groupId: string;
  classroomId: string;
  secret: string;
  state: SessionState;
  startAt: string;
  endAt: string | null;
}

export type AttendanceStatus = 'PRESENT' | 'FLAGGED' | 'ABSENT' | 'REJECTED';

export interface AttendanceRow {
  id: string;
  studentId: string;
  universityNumber: string;
  fullName: string;
  submittedAt: string;
  status: AttendanceStatus;
  verificationScore: number;
  qrValid: boolean;
  soundValid: boolean;
  reason: string | null;
  distanceMeters?: number | null;
  geofenceValid?: boolean | null;
}

export interface RejectedAttempt {
  studentId: string;
  fullName: string;
  universityNumber: string;
  reason: string;
  code: string;
  submittedAt: string;
}

// Server-Sent-Event payloads
export interface QrTokenEvent {
  qrPayload: string;
  soundToken: string;
  window: number;
  expiresAt: number;
}

export interface LiveAttendanceEvent {
  type: 'attendance';
  record: AttendanceRow;
}

export interface LiveRejectedEvent {
  type: 'rejected';
  attempt: RejectedAttempt;
}

export interface LiveEndedEvent {
  type: 'ended';
}

export type LiveEvent = LiveAttendanceEvent | LiveRejectedEvent | LiveEndedEvent;
