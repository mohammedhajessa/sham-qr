import { apiFetch } from './client.js';
import type { LoginResponse, User } from './types.js';

export function login(email: string, password: string): Promise<LoginResponse> {
  return apiFetch<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function refresh(): Promise<LoginResponse> {
  return apiFetch<LoginResponse>('/auth/refresh', { method: 'POST' });
}

export function logout(): Promise<void> {
  return apiFetch<void>('/auth/logout', { method: 'POST' });
}

export function me(): Promise<{ user: User }> {
  return apiFetch<{ user: User }>('/auth/me');
}

export function updateProfile(data: {
  fullName?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<User> {
  return apiFetch<User>('/auth/profile', { method: 'PATCH', body: data });
}

export type ProfileActivity = {
  id: string;
  action: string;
  resource: string | null;
  createdAt: string;
};

export type ProfileRecentSession = {
  id: string;
  groupName: string;
  classroomName: string;
  state: string;
  startAt: string;
};

export type ProfileSummary = {
  account: {
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
    passwordChangedAt: string | null;
  };
  stats: Record<string, number>;
  recentActivity: ProfileActivity[];
  recentSessions: ProfileRecentSession[];
};

export function getProfileSummary(): Promise<ProfileSummary> {
  return apiFetch<ProfileSummary>('/auth/profile/summary');
}
