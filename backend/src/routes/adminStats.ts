import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

// ---------------------------------------------------------------------------
// GET /admin/stats/overview — stat cards for the admin dashboard
// ---------------------------------------------------------------------------
router.get('/stats/overview', async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalTeachers,
      totalStudents,
      totalClassrooms,
      totalGroups,
      sessionsToday,
      activeSessions,
      presentThisWeek,
      recordsThisWeek,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'TEACHER' } }),
      prisma.student.count(),
      prisma.classroom.count(),
      prisma.group.count(),
      prisma.session.count({ where: { startAt: { gte: startOfDay, lt: endOfDay } } }),
      prisma.session.count({ where: { state: 'ACTIVE' } }),
      prisma.attendanceRecord.count({
        where: {
          status: 'PRESENT',
          submittedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
      prisma.attendanceRecord.count({
        where: { submittedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      }),
    ]);

    const avgAttendancePct =
      recordsThisWeek > 0 ? Math.round((presentThisWeek / recordsThisWeek) * 100) : 0;

    res.json({
      totalUsers,
      totalTeachers,
      totalStudents,
      totalClassrooms,
      totalGroups,
      sessionsToday,
      activeSessions,
      avgAttendancePct,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /admin/stats/attendance-trend?days=14
// ---------------------------------------------------------------------------
router.get('/stats/attendance-trend', async (req, res, next) => {
  try {
    const days = Math.min(
      Math.max(Number.parseInt(String(req.query.days ?? '14'), 10) || 14, 1),
      60,
    );
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const windowStart = new Date(startOfToday.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

    const records = await prisma.attendanceRecord.findMany({
      where: { submittedAt: { gte: windowStart } },
      select: { submittedAt: true, status: true },
    });

    const buckets = new Map<string, { present: number; total: number }>();
    for (let i = 0; i < days; i += 1) {
      const d = new Date(windowStart.getTime() + i * 24 * 60 * 60 * 1000);
      buckets.set(dateKey(d), { present: 0, total: 0 });
    }
    for (const r of records) {
      const key = dateKey(r.submittedAt);
      const b = buckets.get(key);
      if (!b) continue;
      b.total += 1;
      if (r.status === 'PRESENT') b.present += 1;
    }

    const trend = Array.from(buckets.entries()).map(([date, b]) => ({
      date,
      presentCount: b.present,
      totalExpected: b.total,
      pct: b.total > 0 ? Math.round((b.present / b.total) * 100) : 0,
    }));
    res.json(trend);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /admin/audit — recent audit log entries for the activity feed
// ---------------------------------------------------------------------------
const auditQuery = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(20),
  action: z.string().optional(),
});

router.get('/audit', async (req, res, next) => {
  try {
    const { limit, action } = auditQuery.parse(req.query);
    const entries = await prisma.auditLog.findMany({
      where: action ? { action: { contains: action } } : undefined,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json(
      entries.map((e) => ({
        id: e.id,
        actorId: e.actorId,
        actorRole: e.actorRole,
        action: e.action,
        resource: e.resource,
        metadata: e.metadata ? safeParse(e.metadata) : null,
        requestId: e.requestId,
        createdAt: e.createdAt,
      })),
    );
  } catch (err) {
    next(err);
  }
});

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

export default router;
