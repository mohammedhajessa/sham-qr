import { apiFetch } from './client.js';
import type { Classroom, TeacherGroup } from './types.js';

export function listMyGroups(): Promise<TeacherGroup[]> {
  return apiFetch<TeacherGroup[]>('/teacher/groups');
}

export function listClassrooms(): Promise<Classroom[]> {
  return apiFetch<Classroom[]>('/teacher/classrooms');
}
