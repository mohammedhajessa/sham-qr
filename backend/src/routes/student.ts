import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { forbidden } from '../lib/errors.js';

const router = Router();
router.use(requireAuth, requireRole('STUDENT'));

router.get('/profile', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: { fullName: true, email: true },
    });
    if (!user) throw forbidden();
    const student = await prisma.student.findUnique({
      where: { userId: req.user!.sub },
      select: { universityNumber: true, level: true, department: true, college: true },
    });
    res.json({ ...user, ...(student ?? {}) });
  } catch (err) {
    next(err);
  }
});

router.get('/groups', async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.sub } });
    if (!student) throw forbidden();
    const rows = await prisma.groupStudent.findMany({
      where: { studentId: student.id },
      include: {
        group: {
          include: {
            course:    { select: { name: true, code: true } },
            teacher:   { select: { fullName: true } },
            schedules: { select: { id: true, dayOfWeek: true, startTime: true, endTime: true } },
            sessions: {
              where: { state: 'ENDED' },
              select: { id: true },
            },
          },
        },
      },
    });

    const result = await Promise.all(
      rows.map(async (r) => {
        const totalSessions = r.group.sessions.length;
        const attended = await prisma.attendanceRecord.count({
          where: {
            studentId: student.id,
            status: { in: ['PRESENT', 'LATE', 'FLAGGED'] },
            session: { groupId: r.groupId, state: 'ENDED' },
          },
        });
        const pct = totalSessions === 0 ? 0 : Math.round((attended / totalSessions) * 100);
        return {
          groupId: r.groupId,
          name: r.group.name,
          teacher: r.group.teacher.fullName,
          groupType: r.group.groupType,
          groupNumber: r.group.groupNumber,
          courseName: r.group.course?.name ?? null,
          courseCode: r.group.course?.code ?? null,
          schedules: r.group.schedules,
          totalSessions,
          attended,
          attendancePercent: pct,
        };
      }),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/attendance', async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.sub } });
    if (!student) throw forbidden();
    const records = await prisma.attendanceRecord.findMany({
      where: { studentId: student.id },
      include: {
        session: {
          include: { group: { select: { name: true } }, classroom: { select: { name: true } } },
        },
      },
      orderBy: { submittedAt: 'desc' },
      take: 200,
    });
    res.json(
      records.map((r) => ({
        id: r.id,
        sessionId: r.sessionId,
        group: r.session.group.name,
        classroom: r.session.classroom.name,
        sessionDate: r.session.startAt,
        submittedAt: r.submittedAt,
        status: r.status,
        verificationScore: r.verificationScore,
        qrValid: r.qrValid,
        soundValid: r.soundValid,
        reason: r.reason,
      })),
    );
  } catch (err) {
    next(err);
  }
});

// Return the active session for a group the student is enrolled in (so the
// app can pre-fill sessionId before scanning).
router.get('/active-session/:groupId', async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.sub } });
    if (!student) throw forbidden();
    const enrolled = await prisma.groupStudent.findUnique({
      where: {
        groupId_studentId: { groupId: req.params.groupId, studentId: student.id },
      },
    });
    if (!enrolled) throw forbidden();
    const session = await prisma.session.findFirst({
      where: { groupId: req.params.groupId, state: 'ACTIVE' },
      select: { id: true, startAt: true, classroomId: true },
    });
    res.json(session ?? null);
  } catch (err) {
    next(err);
  }
});

export default router;
