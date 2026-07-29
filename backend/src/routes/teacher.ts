import { Router, type NextFunction, type Request, type Response } from 'express';
import ExcelJS from 'exceljs';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { forbidden } from '../lib/errors.js';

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

async function exportOwnedAttendanceReport(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : undefined;
    const teacherScopedWhere =
      req.user!.role === 'ADMIN' ? {} : { teacherId: req.user!.sub };

    if (groupId) {
      const owned = await prisma.group.findFirst({
        where: { id: groupId, ...teacherScopedWhere },
        select: { id: true },
      });
      if (!owned) throw forbidden('You cannot export attendance for this group');
    }

    const sessions = await prisma.session.findMany({
      where: {
        state: 'ENDED',
        group: {
          ...teacherScopedWhere,
          ...(groupId ? { id: groupId } : {}),
        },
      },
      include: {
        group: true,
        classroom: true,
        records: { include: { student: { include: { user: true } } } },
      },
      orderBy: { startAt: 'desc' },
    });

    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet('Attendance');
    sheet.columns = [
      { header: 'Session', key: 'session', width: 22 },
      { header: 'Group', key: 'group', width: 18 },
      { header: 'Classroom', key: 'classroom', width: 14 },
      { header: 'Date', key: 'date', width: 20 },
      { header: 'Univ. No', key: 'universityNumber', width: 14 },
      { header: 'Student', key: 'student', width: 26 },
      { header: 'Status', key: 'status', width: 10 },
      { header: 'Score', key: 'score', width: 8 },
      { header: 'QR', key: 'qr', width: 6 },
      { header: 'Sound', key: 'sound', width: 8 },
    ];

    for (const s of sessions) {
      for (const r of s.records) {
        sheet.addRow({
          session: s.id,
          group: s.group.name,
          classroom: s.classroom.name,
          date: s.startAt.toISOString(),
          universityNumber: r.student.universityNumber,
          student: r.student.user.fullName,
          status: r.status,
          score: r.verificationScore,
          qr: r.qrValid ? 'Y' : 'N',
          sound: r.soundValid ? 'Y' : 'N',
        });
      }
    }

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', 'attachment; filename=attendance.xlsx');
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
}

// Teacher export: same layout as admin attendance export, scoped to owned groups.
router.get('/reports/attendance.xlsx', exportOwnedAttendanceReport);
// Backward-compatible alias used by older web client code.
router.get('/reports/groups-attendance.xlsx', exportOwnedAttendanceReport);

export default router;
