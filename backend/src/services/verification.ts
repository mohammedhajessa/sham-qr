import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { verifySubmission } from './token.js';
import { evaluateGeofence } from './geofence.js';
import { liveHub, type RejectedPayload, type RejectionCode } from './liveHub.js';
import { writeAudit } from './audit.js';

export interface VerifyRequest {
  sessionId: string;
  studentId: string;
  qrPayload: string;
  soundToken?: string;
  deviceFingerprint: string;
  latitude?: number;
  longitude?: number;
  requestId?: string;
}

export interface AcceptedResult {
  outcome: 'ACCEPTED';
  recordId: string;
  status: 'PRESENT' | 'FLAGGED';
  verificationScore: number;
  qrValid: boolean;
  soundValid: boolean;
  geofenceValid: boolean;
  distanceMeters: number | null;
  reason: string | null;
}

export interface RejectedResult {
  outcome: 'REJECTED';
  code: RejectionCode;
  reason: string;
  httpStatus: number;
}

export type VerificationOutcome = AcceptedResult | RejectedResult;

/**
 * Full verification pipeline. Caller is the attendance submit route.
 *
 * Order matters: cheap checks first, DB writes last. Rejected outcomes are
 * broadcast to the teacher's live feed and audit-logged; they never persist
 * an AttendanceRecord row (the unique (sessionId, studentId) constraint means
 * the student can still retry with valid credentials).
 */
export async function runVerification(req: VerifyRequest): Promise<VerificationOutcome> {
  const session = await prisma.session.findUnique({
    where: { id: req.sessionId },
    include: { classroom: true },
  });
  if (!session) {
    return reject(req, 'SESSION_INACTIVE', 'Session not found', 404);
  }
  if (session.state !== 'ACTIVE') {
    return reject(req, 'SESSION_INACTIVE', 'Session is not active', 400);
  }

  const enrolled = await prisma.groupStudent.findUnique({
    where: { groupId_studentId: { groupId: session.groupId, studentId: req.studentId } },
  });
  if (!enrolled) {
    return reject(req, 'NOT_ENROLLED', 'Not enrolled in this group', 403);
  }

  const existing = await prisma.attendanceRecord.findUnique({
    where: { sessionId_studentId: { sessionId: session.id, studentId: req.studentId } },
  });
  if (existing) {
    return reject(req, 'DUPLICATE', 'Attendance already submitted', 409);
  }

  const { qrValid, soundValid, window } = verifySubmission({
    secret: session.secret,
    sessionId: session.id,
    qrPayload: req.qrPayload,
    soundToken: req.soundToken,
  });

  if (!qrValid || window == null) {
    return reject(req, 'QR_INVALID', 'QR code is invalid or expired', 400);
  }

  // Nonce check: single-use per (session, student, window). Atomic insert.
  try {
    await prisma.submissionNonce.create({
      data: { sessionId: session.id, studentId: req.studentId, window: BigInt(window) },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return reject(req, 'AUTH_REPLAY', 'Token already used for this window', 403);
    }
    throw err;
  }

  // Device binding: lock-on-first. Hard reject on mismatch.
  const binding = await prisma.deviceBinding.findUnique({
    where: { studentId: req.studentId },
  });
  if (!binding) {
    await prisma.deviceBinding.create({
      data: { studentId: req.studentId, deviceFingerprint: req.deviceFingerprint },
    });
  } else if (binding.deviceFingerprint !== req.deviceFingerprint) {
    return reject(req, 'DEVICE_MISMATCH', 'Device does not match the bound phone', 403);
  }

  // Geofence: soft flag when outside radius (indoor GPS drifts).
  const geo = evaluateGeofence({
    classroom: {
      latitude: session.classroom.latitude,
      longitude: session.classroom.longitude,
      radiusMeters: session.classroom.radiusMeters,
    },
    studentLat: req.latitude,
    studentLon: req.longitude,
  });

  const geofenceValid = geo.valid;
  const verificationScore =
    (qrValid ? 40 : 0) + (soundValid ? 40 : 0) + (geofenceValid ? 20 : 0);

  let status: 'PRESENT' | 'FLAGGED' = 'PRESENT';
  let reason: string | null = null;
  if (!soundValid) {
    status = 'FLAGGED';
    reason = !qrValid ? 'فشل التحقق من QR والصوت' : 'فشل التحقق من الصوت';
  } else if (!qrValid) {
    status = 'FLAGGED';
    reason = 'فشل التحقق من رمز QR';
  } else if (!geofenceValid) {
    status = 'FLAGGED';
    reason =
      geo.distanceMeters != null
        ? `خارج نطاق القاعة (${geo.distanceMeters} م)`
        : 'خارج نطاق القاعة (لا توجد إحداثيات)';
  } else {
    reason = 'تم التحقق من QR والصوت بنجاح';
  }

  const record = await prisma.attendanceRecord.create({
    data: {
      sessionId: session.id,
      studentId: req.studentId,
      qrValid,
      soundValid,
      geofenceValid,
      verificationScore,
      deviceFingerprint: req.deviceFingerprint,
      latitude: req.latitude ?? null,
      longitude: req.longitude ?? null,
      distanceMeters: geo.distanceMeters,
      status,
      reason,
    },
    include: { student: { include: { user: true } } },
  });

  liveHub.broadcast(session.id, {
    type: 'attendance',
    record: {
      id: record.id,
      studentId: record.studentId,
      universityNumber: record.student.universityNumber,
      fullName: record.student.user.fullName,
      submittedAt: record.submittedAt,
      status: record.status,
      verificationScore: record.verificationScore,
      qrValid: record.qrValid,
      soundValid: record.soundValid,
      geofenceValid: record.geofenceValid,
      distanceMeters: record.distanceMeters,
      reason: record.reason,
    },
  });

  return {
    outcome: 'ACCEPTED',
    recordId: record.id,
    status,
    verificationScore,
    qrValid,
    soundValid,
    geofenceValid,
    distanceMeters: geo.distanceMeters,
    reason,
  };
}

async function reject(
  req: VerifyRequest,
  code: RejectionCode,
  reason: string,
  httpStatus: number,
): Promise<RejectedResult> {
  // Broadcast to teacher's live feed (fire-and-forget, ephemeral).
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.studentId },
      include: { user: { select: { fullName: true } } },
    });
    if (student) {
      const attempt: RejectedPayload = {
        studentId: student.id,
        universityNumber: student.universityNumber,
        fullName: student.user.fullName,
        reason,
        code,
        submittedAt: new Date().toISOString(),
      };
      liveHub.broadcast(req.sessionId, { type: 'rejected', attempt });
    }
  } catch (err) {
    console.error('[verification] rejected broadcast failed', err);
  }

  await writeAudit({
    actorId: req.studentId,
    actorRole: 'STUDENT',
    action: 'attendance.reject',
    resource: `session:${req.sessionId}`,
    metadata: {
      code,
      reason,
      deviceFingerprint: req.deviceFingerprint,
    },
    requestId: req.requestId ?? null,
  });

  return { outcome: 'REJECTED', code, reason, httpStatus };
}
