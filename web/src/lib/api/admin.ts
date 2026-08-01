import { apiFetch } from './client.js';
import type { Classroom, Role, User } from './types.js';

export interface PagedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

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

export interface AdminUser extends User {
  createdAt: string;
}

export interface AdminStudent {
  id: string;
  universityNumber: string;
  level: string | null;
  department: string | null;
  college: string | null;
  email: string;
  fullName: string;
  groupsCount: number;
  deviceBound: boolean;
  deviceBoundAt: string | null;
}

export interface GroupStudent {
  id: string;
  universityNumber: string;
  level: string | null;
  department: string | null;
  college: string | null;
  fullName: string;
  email: string;
}

export interface AdminCourse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  college: string | null;
  department: string | null;
  creditHours: number | null;
  semester: string | null;
  level: string | null;
  createdAt: string;
  _count: { groups: number };
}

export interface CoursesMeta {
  colleges: { id: string; name: string }[];
  departments: { id: string; name: string; collegeId: string }[];
}

export interface GroupSchedule {
  id: string;
  groupId: string;
  dayOfWeek: 'SAT' | 'SUN' | 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';
  startTime: string;
  endTime: string;
}

export interface AdminGroup {
  id: string;
  name: string;
  courseId: string | null;
  course: { id: string; name: string; code: string } | null;
  teacherId: string;
  groupType: 'theoretical' | 'practical' | null;
  groupNumber: string | null;
  maxStudents: number | null;
  schedules: GroupSchedule[];
  createdAt: string;
  teacher: { id: string; fullName: string; email: string };
  _count: { students: number };
}

export interface GroupListQuery {
  page?: number;
  limit?: number;
  courseId?: string;
  teacherId?: string;
  groupType?: string;
  search?: string;
}

export interface ScheduleConflict {
  day: string;
  time: string;
  groupName: string;
}

export interface ReplaceSchedulesResult {
  schedules: GroupSchedule[];
  conflicts: ScheduleConflict[];
}

export interface ListQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: Role;
  department?: string;
  college?: string;
  level?: string;
}

export interface StudentMeta {
  departments: string[];
  colleges: string[];
  levels: string[];
}

function buildQuery(q: ListQuery): string {
  const p = new URLSearchParams();
  if (q.page)       p.set('page',       String(q.page));
  if (q.limit)      p.set('limit',      String(q.limit));
  if (q.search)     p.set('search',     q.search);
  if (q.role)       p.set('role',       q.role);
  if (q.department) p.set('department', q.department);
  if (q.college)    p.set('college',    q.college);
  if (q.level)      p.set('level',      q.level);
  const s = p.toString();
  return s ? `?${s}` : '';
}

// Users -----------------------------------------------------------------------
export const listUsers = (q: ListQuery = {}) =>
  apiFetch<PagedResponse<AdminUser>>(`/admin/users${buildQuery(q)}`);
export const getAttendanceReportPreview = (groupId?: string) => {
  const p = new URLSearchParams();
  if (groupId) p.set('groupId', groupId);
  const qs = p.toString();
  return apiFetch<AttendancePreviewResponse>(`/admin/reports/attendance/preview${qs ? `?${qs}` : ''}`);
};
export const createUser = (data: {
  email: string;
  password: string;
  fullName: string;
  role: 'ADMIN' | 'TEACHER';
}) => apiFetch<User>('/admin/users', { method: 'POST', body: data });
export const updateUser = (id: string, data: Partial<{ email: string; fullName: string; role: Role; password: string }>) =>
  apiFetch<User>(`/admin/users/${id}`, { method: 'PATCH', body: data });
export const deleteUser = (id: string) =>
  apiFetch<void>(`/admin/users/${id}`, { method: 'DELETE' });

// Students --------------------------------------------------------------------
export const listStudents = (q: ListQuery = {}) =>
  apiFetch<PagedResponse<AdminStudent>>(`/admin/students${buildQuery(q)}`);
export const getStudentMeta = () =>
  apiFetch<StudentMeta>('/admin/students/meta');
export const createStudent = (data: {
  email: string;
  password: string;
  fullName: string;
  universityNumber: string;
  level?: string;
  department?: string;
  college?: string;
}) => apiFetch<AdminStudent>('/admin/students', { method: 'POST', body: data });
export const updateStudent = (id: string, data: Partial<{
  universityNumber: string | null;
  level: string | null;
  department: string | null;
  college: string | null;
  email: string;
  fullName: string;
  password: string;
}>) => apiFetch<{ ok: true }>(`/admin/students/${id}`, { method: 'PATCH', body: data });
export const resetDeviceBinding = (studentId: string) =>
  apiFetch<{ ok: true; hadBinding: boolean }>(`/admin/device-bindings/${studentId}/reset`, { method: 'POST', body: {} });

// Classrooms ------------------------------------------------------------------
export const listClassrooms = () => apiFetch<Classroom[]>('/admin/classrooms');
export const createClassroom = (data: {
  name: string;
  code?: string | null;
  building?: string | null;
  capacity: number;
  status?: string;
  latitude?: number | null;
  longitude?: number | null;
  radiusMeters?: number | null;
}) => apiFetch<Classroom>('/admin/classrooms', { method: 'POST', body: data });
export const updateClassroom = (id: string, data: Partial<{
  name: string;
  code: string | null;
  building: string | null;
  capacity: number;
  status: string;
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number | null;
}>) => apiFetch<Classroom>(`/admin/classrooms/${id}`, { method: 'PATCH', body: data });
export const deleteClassroom = (id: string) =>
  apiFetch<void>(`/admin/classrooms/${id}`, { method: 'DELETE' });

// Courses ---------------------------------------------------------------------
export interface CourseListQuery {
  search?: string;
  college?: string;
  department?: string;
  level?: string;
}
export const getCoursesMeta = () => apiFetch<CoursesMeta>('/admin/courses/meta');
export const listCourses = (q: CourseListQuery = {}) => {
  const p = new URLSearchParams();
  if (q.search)     p.set('search',     q.search);
  if (q.college)    p.set('college',    q.college);
  if (q.department) p.set('department', q.department);
  if (q.level)      p.set('level',      q.level);
  const qs = p.toString();
  return apiFetch<AdminCourse[]>(`/admin/courses${qs ? `?${qs}` : ''}`);
};
export const createCourse = (data: { name: string; code: string; description?: string; college?: string; department?: string; creditHours?: number; semester?: string; level?: string }) =>
  apiFetch<AdminCourse>('/admin/courses', { method: 'POST', body: data });
export const updateCourse = (id: string, data: Partial<{ name: string; code: string; description: string | null; college: string | null; department: string | null; creditHours: number | null; semester: string | null; level: string | null }>) =>
  apiFetch<AdminCourse>(`/admin/courses/${id}`, { method: 'PATCH', body: data });
export const deleteCourse = (id: string) =>
  apiFetch<void>(`/admin/courses/${id}`, { method: 'DELETE' });

// Groups ----------------------------------------------------------------------
export const listGroups = (q: GroupListQuery = {}) => {
  const p = new URLSearchParams();
  if (q.page)      p.set('page',      String(q.page));
  if (q.limit)     p.set('limit',     String(q.limit));
  if (q.courseId)  p.set('courseId',  q.courseId);
  if (q.teacherId) p.set('teacherId', q.teacherId);
  if (q.groupType) p.set('groupType', q.groupType);
  if (q.search)    p.set('search',    q.search);
  const qs = p.toString();
  return apiFetch<PagedResponse<AdminGroup>>(`/admin/groups${qs ? `?${qs}` : ''}`);
};
export const createGroup = (data: { courseId?: string | null; name?: string; teacherId: string; groupType?: string | null; groupNumber?: string | null; maxStudents?: number | null }) =>
  apiFetch<AdminGroup>('/admin/groups', { method: 'POST', body: data });
export const updateGroup = (id: string, data: Partial<{ courseId: string | null; name: string; teacherId: string; groupType: string | null; groupNumber: string | null; maxStudents: number | null }>) =>
  apiFetch<AdminGroup>(`/admin/groups/${id}`, { method: 'PATCH', body: data });

// Group schedules -------------------------------------------------------------
export const listGroupSchedules = (groupId: string) =>
  apiFetch<GroupSchedule[]>(`/admin/groups/${groupId}/schedules`);
export const addGroupSchedule = (groupId: string, data: { dayOfWeek: string; startTime: string; endTime: string }) =>
  apiFetch<GroupSchedule>(`/admin/groups/${groupId}/schedules`, { method: 'POST', body: data });
export const deleteGroupSchedule = (groupId: string, scheduleId: string) =>
  apiFetch<void>(`/admin/groups/${groupId}/schedules/${scheduleId}`, { method: 'DELETE' });
export const replaceGroupSchedules = (groupId: string, slots: { dayOfWeek: string; startTime: string; endTime: string }[]) =>
  apiFetch<ReplaceSchedulesResult>(`/admin/groups/${groupId}/schedules`, { method: 'PUT', body: { slots } });
export const listGroupStudents = (id: string) =>
  apiFetch<GroupStudent[]>(`/admin/groups/${id}/students`);
export const addGroupStudents = (id: string, studentIds: string[]) =>
  apiFetch<{ added: number; alreadyEnrolled: number; notFound: string[] }>(
    `/admin/groups/${id}/students`,
    { method: 'POST', body: { studentIds } },
  );
export const removeGroupStudent = (groupId: string, studentId: string) =>
  apiFetch<void>(`/admin/groups/${groupId}/students/${studentId}`, { method: 'DELETE' });
export const switchGroupStudentsBulk = (groupId: string, studentIds: string[], newGroupId: string) =>
  apiFetch<{ success: true }>(`/admin/groups/${groupId}/switch-students`, { method: 'POST', body: { studentIds, newGroupId } });

export interface EnrollPreviewRow {
  row: number;
  universityNumber: string;
  fullName: string | null;
  department: string | null;
  college: string | null;
  level: string | null;
  studentId: string | null;
  status: 'found' | 'alreadyEnrolled' | 'notFound';
}
export interface EnrollPreviewResponse {
  rows: EnrollPreviewRow[];
  summary: { total: number; found: number; alreadyEnrolled: number; notFound: number };
  foundIds: string[];
}
export interface StudentScheduleGroup {
  id: string;
  name: string;
  groupType: 'theoretical' | 'practical' | null;
  groupNumber: string | null;
  course: { id: string; name: string; code: string; college: string | null; department: string | null; creditHours: number | null; semester: string | null } | null;
  teacher: { id: string; fullName: string; email: string };
  schedules: GroupSchedule[];
}
export interface StudentSchedule {
  id: string;
  universityNumber: string;
  fullName: string;
  email: string;
  college: string | null;
  department: string | null;
  level: string | null;
  groups: StudentScheduleGroup[];
}
export const getStudentSchedule = (studentId: string) =>
  apiFetch<StudentSchedule>(`/admin/students/${studentId}/schedule`);

export const enrollPreview = (groupId: string, fileBase64: string) =>
  apiFetch<EnrollPreviewResponse>(`/admin/groups/${groupId}/enroll-preview`, {
    method: 'POST',
    body: { fileBase64 },
  });

// Colleges & Departments -----------------------------------------------------

export interface College {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  createdAt: string;
}

export interface Department {
  id: string;
  collegeId: string;
  name: string;
  code: string | null;
  description: string | null;
  college?: College;
  createdAt: string;
}

export const fetchColleges = () => apiFetch<College[]>('/admin/colleges');
export const createCollege = (data: { name: string; code?: string; description?: string }) =>
  apiFetch<College>('/admin/colleges', { method: 'POST', body: data });
export const updateCollege = (id: string, data: { name?: string; code?: string; description?: string }) =>
  apiFetch<College>(`/admin/colleges/${id}`, { method: 'PATCH', body: data });
export const deleteCollege = (id: string) =>
  apiFetch(`/admin/colleges/${id}`, { method: 'DELETE' });

export const fetchDepartments = (collegeId?: string) => {
  const q = collegeId ? `?collegeId=${encodeURIComponent(collegeId)}` : '';
  return apiFetch<Department[]>(`/admin/departments${q}`);
};
export const createDepartment = (data: { collegeId: string; name: string; code?: string; description?: string }) =>
  apiFetch<Department>('/admin/departments', { method: 'POST', body: data });
export const updateDepartment = (id: string, data: { name?: string; code?: string; description?: string }) =>
  apiFetch<Department>(`/admin/departments/${id}`, { method: 'PATCH', body: data });
export const deleteDepartment = (id: string) =>
  apiFetch(`/admin/departments/${id}`, { method: 'DELETE' });
