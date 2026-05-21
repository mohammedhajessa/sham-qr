import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('TEACHER', 'ADMIN'));

// Groups owned by the calling teacher. Admins see all.
router.get('/groups', async (req, res, next) => {
  try {
    const where = req.user!.role === 'ADMIN' ? {} : { teacherId: req.user!.sub };
    const groups = await prisma.group.findMany({
      where,
      include: {
        _count: { select: { students: true, sessions: true } },
        course: { select: { id: true, code: true, name: true } },
        schedules: {
          select: { dayOfWeek: true, startTime: true, endTime: true },
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        },
      },
      orderBy: { name: 'asc' },
    });
    res.json(groups);
  } catch (err) {
    next(err);
  }
});

// Classrooms are a shared pool; teachers need them to create sessions.
router.get('/classrooms', async (_req, res, next) => {
  try {
    const rooms = await prisma.classroom.findMany({ orderBy: { name: 'asc' } });
    res.json(rooms);
  } catch (err) {
    next(err);
  }
});

export default router;
