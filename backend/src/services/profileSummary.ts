import { prisma } from '../lib/prisma.js';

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

export async function getProfileSummary(userId: string, role: string): Promise<ProfileSummary> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      createdAt: true,
      updatedAt: true,
      lastLoginAt: true,
      passwordChangedAt: true,
    },
  });
  if (!user) {
    return {
      account: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastLoginAt: null,
        passwordChangedAt: null,
      },
      stats: {},
      recentActivity: [],
      recentSessions: [],
    };
  }

  const [activityRows, stats, recentSessions] = await Promise.all([
    prisma.auditLog.findMany({
      where: { actorId: userId },
      orderBy: { createdAt: 'desc' },
      take: 12,
      select: { id: true, action: true, resource: true, createdAt: true },
    }),
    loadRoleStats(userId, role),
    role === 'TEACHER' ? loadTeacherRecentSessions(userId) : Promise.resolve([]),
  ]);

  return {
    account: {
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      passwordChangedAt: user.passwordChangedAt?.toISOString() ?? null,
    },
    stats,
    recentActivity: activityRows.map((e) => ({
      id: e.id,
      action: e.action,
      resource: e.resource,
      createdAt: e.createdAt.toISOString(),
    })),
    recentSessions,
  };
}

async function loadRoleStats(userId: string, role: string): Promise<Record<string, number>> {
  if (role === 'TEACHER') {
    const [groups, sessions, activeSessions, studentsEnrolled] = await Promise.all([
      prisma.group.count({ where: { teacherId: userId } }),
      prisma.session.count({ where: { createdById: userId } }),
      prisma.session.count({ where: { createdById: userId, state: 'ACTIVE' } }),
      prisma.groupStudent.count({
        where: { group: { teacherId: userId } },
      }),
    ]);
    return { groups, sessions, activeSessions, studentsEnrolled };
  }

  if (role === 'ADMIN') {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
    const [totalStudents, totalGroups, sessionsToday, activeSessions] = await Promise.all([
      prisma.student.count(),
      prisma.group.count(),
      prisma.session.count({ where: { startAt: { gte: startOfDay, lt: endOfDay } } }),
      prisma.session.count({ where: { state: 'ACTIVE' } }),
    ]);
    return { totalStudents, totalGroups, sessionsToday, activeSessions };
  }

  return {};
}

async function loadTeacherRecentSessions(userId: string): Promise<ProfileRecentSession[]> {
  const rows = await prisma.session.findMany({
    where: { createdById: userId },
    orderBy: { startAt: 'desc' },
    take: 5,
    select: {
      id: true,
      state: true,
      startAt: true,
      group: { select: { name: true } },
      classroom: { select: { name: true } },
    },
  });
  return rows.map((s) => ({
    id: s.id,
    groupName: s.group.name,
    classroomName: s.classroom.name,
    state: s.state,
    startAt: s.startAt.toISOString(),
  }));
}
