import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { badRequest, forbidden, notFound } from '../lib/errors.js';
import {
  WINDOW_MS,
  currentPayload,
  generateSessionSecret,
} from '../services/token.js';
import { liveHub } from '../services/liveHub.js';

const router = Router();
router.use(requireAuth, requireRole('TEACHER', 'ADMIN'));

const createSchema = z.object({
  groupId: z.string(),
  classroomId: z.string(),
  startAt: z.string().datetime().optional(),
});

const updateAttendanceStatusSchema = z.object({
  status: z.enum(['PRESENT', 'FLAGGED', 'ABSENT']),
  reason: z.string().trim().min(1).max(500).optional(),
});

// List sessions the caller can see.
router.get('/', async (req, res, next) => {
  try {
    const where =
      req.user!.role === 'ADMIN'
        ? {}
        : { group: { teacherId: req.user!.sub } };
    const sessions = await prisma.session.findMany({
      where,
      include: {
        group: { select: { id: true, name: true } },
        classroom: { select: { id: true, name: true } },
        _count: { select: { records: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json(sessions);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const group = await prisma.group.findUnique({ where: { id: data.groupId } });
    if (!group) throw notFound('Group not found');
    if (req.user!.role !== 'ADMIN' && group.teacherId !== req.user!.sub) {
      throw forbidden('You are not the teacher of this group');
    }
    const classroom = await prisma.classroom.findUnique({
      where: { id: data.classroomId },
    });
    if (!classroom) throw notFound('Classroom not found');

    const session = await prisma.session.create({
      data: {
        groupId: data.groupId,
        classroomId: data.classroomId,
        startAt: data.startAt ? new Date(data.startAt) : new Date(),
        secret: generateSessionSecret(),
        createdById: req.user!.sub,
        state: 'CREATED',
      },
    });
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/activate', async (req, res, next) => {
  try {
    const session = await loadOwned(req.params.id, req.user!);
    if (session.state === 'ENDED') throw badRequest('Session already ended');
    const updated = await prisma.session.update({
      where: { id: session.id },
      data: { state: 'ACTIVE', startAt: new Date() },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/end', async (req, res, next) => {
  try {
    const session = await loadOwned(req.params.id, req.user!);
    const updated = await prisma.session.update({
      where: { id: session.id },
      data: { state: 'ENDED', endAt: new Date() },
    });

    // Mark all enrolled students with no record as ABSENT.
    const enrollments = await prisma.groupStudent.findMany({
      where: { groupId: session.groupId },
      select: { studentId: true },
    });
    const existing = await prisma.attendanceRecord.findMany({
      where: { sessionId: session.id },
      select: { studentId: true },
    });
    const presentSet = new Set(existing.map((e) => e.studentId));
    const absentees = enrollments
      .map((e) => e.studentId)
      .filter((id) => !presentSet.has(id));

    if (absentees.length > 0) {
      await prisma.attendanceRecord.createMany({
        data: absentees.map((studentId) => ({
          sessionId: session.id,
          studentId,
          qrValid: false,
          soundValid: false,
          geofenceValid: false,
          verificationScore: 0,
          deviceFingerprint: '',
          status: 'ABSENT',
          reason: 'لم يتم التسجيل قبل انتهاء الجلسة',
        })),
      });
    }

    liveHub.broadcast(session.id, { type: 'ended' });
    liveHub.close(session.id);
    res.json({ ...updated, absentMarked: absentees.length });
  } catch (err) {
    next(err);
  }
});

// SSE: rotating QR + sound token stream for the teacher to project/broadcast.
router.get('/:id/qr-stream', async (req, res, next) => {
  try {
    const session = await loadOwned(req.params.id, req.user!);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const send = () => {
      if (res.writableEnded) return;
      const payload = currentPayload(session.secret, session.id);
      res.write(`event: token\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    send();
    const interval = setInterval(send, WINDOW_MS);
    const heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(': ping\n\n');
    }, 15_000);

    req.on('close', () => {
      clearInterval(interval);
      clearInterval(heartbeat);
    });
  } catch (err) {
    next(err);
  }
});

// SSE: live attendance arrivals for the teacher dashboard.
router.get('/:id/live', async (req, res, next) => {
  try {
    const session = await loadOwned(req.params.id, req.user!);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const initial = await prisma.attendanceRecord.findMany({
      where: { sessionId: session.id },
      include: { student: { include: { user: true } } },
      orderBy: { submittedAt: 'asc' },
    });
    res.write(
      `event: snapshot\ndata: ${JSON.stringify(initial.map(formatRecord))}\n\n`,
    );

    const unsubscribe = liveHub.subscribe(session.id, (msg) => {
      if (res.writableEnded) return;
      res.write(`event: ${msg.type}\ndata: ${JSON.stringify(msg)}\n\n`);
    });

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(': ping\n\n');
    }, 15_000);

    req.on('close', () => {
      unsubscribe();
      clearInterval(heartbeat);
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const session = await loadOwned(req.params.id, req.user!);
    const [full, records] = await Promise.all([
      prisma.session.findUnique({
        where: { id: session.id },
        include: {
          group: { select: { id: true, name: true } },
          classroom: { select: { id: true, name: true } },
        },
      }),
      prisma.attendanceRecord.findMany({
        where: { sessionId: session.id },
        include: { student: { include: { user: true } } },
        orderBy: { submittedAt: 'asc' },
      }),
    ]);
    res.json({ ...full, records: records.map(formatRecord) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/records/:recordId/status', async (req, res, next) => {
  try {
    const session = await loadOwned(req.params.id, req.user!);
    const payload = updateAttendanceStatusSchema.parse(req.body);
    const existing = await prisma.attendanceRecord.findFirst({
      where: { id: req.params.recordId, sessionId: session.id },
      include: { student: { include: { user: true } } },
    });
    if (!existing) throw notFound('Attendance record not found');

    const customReason = payload.reason?.trim();
    const autoReason =
      payload.status === 'FLAGGED'
        ? 'تم تعديل الحالة يدوياً بواسطة المدرّس (مشروط)'
        : payload.status === 'PRESENT'
          ? 'تم تعديل الحالة يدوياً بواسطة المدرّس (حاضر)'
          : 'تم تعديل الحالة يدوياً بواسطة المدرّس (غائب)';

    const updated = await prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: {
        status: payload.status,
        reason: customReason || autoReason,
      },
      include: { student: { include: { user: true } } },
    });

    res.json(formatRecord(updated));
  } catch (err) {
    next(err);
  }
});

async function loadOwned(id: string, user: { sub: string; role: string }) {
  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) throw notFound('Session not found');
  if (user.role !== 'ADMIN') {
    const group = await prisma.group.findUnique({ where: { id: session.groupId } });
    if (!group || group.teacherId !== user.sub) throw forbidden();
  }
  return session;
}

function formatRecord(r: {
  id: string;
  studentId: string;
  submittedAt: Date;
  status: string;
  verificationScore: number;
  qrValid: boolean;
  soundValid: boolean;
  geofenceValid: boolean;
  distanceMeters: number | null;
  reason: string | null;
  student: { universityNumber: string; user: { fullName: string } };
}) {
  return {
    id: r.id,
    studentId: r.studentId,
    universityNumber: r.student.universityNumber,
    fullName: r.student.user.fullName,
    submittedAt: r.submittedAt,
    status: r.status,
    verificationScore: r.verificationScore,
    qrValid: r.qrValid,
    soundValid: r.soundValid,
    geofenceValid: r.geofenceValid,
    distanceMeters: r.distanceMeters,
    reason: r.reason,
  };
}

export default router;
