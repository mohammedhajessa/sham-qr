import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { forbidden, HttpError } from '../lib/errors.js';
import { runVerification } from '../services/verification.js';

const router = Router();

const submitSchema = z.object({
  sessionId: z.string().min(1),
  qrPayload: z.string().min(1),
  soundToken: z.string().optional(),
  deviceFingerprint: z.string().min(8),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const limiter = rateLimit({
  windowMs: 1000,
  limit: process.env.NODE_ENV === 'test' ? 10_000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

router.post(
  '/submit',
  limiter,
  requireAuth,
  requireRole('STUDENT'),
  async (req, res, next) => {
    try {
      const data = submitSchema.parse(req.body);
      const student = await prisma.student.findUnique({
        where: { userId: req.user!.sub },
      });
      if (!student) throw forbidden('No student profile for this user');

      const result = await runVerification({
        sessionId: data.sessionId,
        studentId: student.id,
        qrPayload: data.qrPayload,
        soundToken: data.soundToken,
        deviceFingerprint: data.deviceFingerprint,
        latitude: data.latitude,
        longitude: data.longitude,
        requestId: (req as { requestId?: string }).requestId,
      });

      if (result.outcome === 'REJECTED') {
        throw new HttpError(result.httpStatus, result.reason, { code: result.code });
      }

      res.status(201).json({
        status: result.status,
        verificationScore: result.verificationScore,
        qrValid: result.qrValid,
        soundValid: result.soundValid,
        geofenceValid: result.geofenceValid,
        distanceMeters: result.distanceMeters,
        reason: result.reason,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
