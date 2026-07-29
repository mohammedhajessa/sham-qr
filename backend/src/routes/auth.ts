import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { unauthorized } from '../lib/errors.js';
import { writeAudit } from '../services/audit.js';
import {
  signAccessToken,
  signRefreshToken,
  hashPassword,
  verifyPassword,
  verifyRefreshToken,
  type Role,
} from '../services/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { getProfileSummary } from '../services/profileSummary.js';
import { env } from '../lib/env.js';

const router = Router();

// 5 login attempts per minute per IP. Logged to AuditLog when the limit kicks in.
const loginLimiter = rateLimit({
  windowMs: 60_000,
  limit: process.env.NODE_ENV === 'test' ? 1000 : 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    void writeAudit({
      action: 'auth.login.rate_limited',
      metadata: { ip: req.ip, email: (req.body as { email?: string })?.email ?? null },
      requestId: req.requestId ?? null,
    });
    res.status(429).json({
      error: 'RateLimited',
      message: 'Too many login attempts. Try again in a minute.',
    });
  },
});

const REFRESH_COOKIE = 'sa_refresh';
const REFRESH_COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.NODE_ENV === 'production',
  path: '/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      void writeAudit({
        action: 'auth.login.failure',
        metadata: { email, reason: 'unknown_user' },
        requestId: req.requestId ?? null,
      });
      throw unauthorized('Invalid credentials');
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      void writeAudit({
        actorId: user.id,
        actorRole: user.role,
        action: 'auth.login.failure',
        metadata: { email, reason: 'bad_password' },
        requestId: req.requestId ?? null,
      });
      throw unauthorized('Invalid credentials');
    }

    const access = signAccessToken({
      sub: user.id,
      role: user.role as Role,
      email: user.email,
    });
    const refresh = signRefreshToken({ sub: user.id });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    res.cookie(REFRESH_COOKIE, refresh, REFRESH_COOKIE_OPTS);
    res.json({
      accessToken: access,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw unauthorized('Missing refresh cookie');
    const payload = verifyRefreshToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw unauthorized('User no longer exists');
    if (
      user.passwordChangedAt &&
      typeof payload.iat === 'number' &&
      payload.iat * 1000 < user.passwordChangedAt.getTime()
    ) {
      throw unauthorized('Refresh token is no longer valid');
    }
    const access = signAccessToken({
      sub: user.id,
      role: user.role as Role,
      email: user.email,
    });
    res.json({
      accessToken: access,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie(REFRESH_COOKIE, { path: '/auth' });
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: { id: true, email: true, fullName: true, role: true },
    });
    if (!user) throw unauthorized();
    res.json(user);
  } catch (err) {
    next(err);
  }
});

router.get('/profile/summary', requireAuth, async (req, res, next) => {
  try {
    const summary = await getProfileSummary(req.user!.sub, req.user!.role);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

const updateProfileSchema = z
  .object({
    fullName: z.string().min(1).optional(),
    email: z.string().email().optional(),
    currentPassword: z.string().optional(),
    newPassword: z.string().min(6).optional(),
  })
  .refine(
    (v) => !v.newPassword || v.currentPassword,
    { message: 'currentPassword is required when setting a new password', path: ['currentPassword'] },
  );

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const data = updateProfileSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
    if (!user) throw unauthorized();

    if (data.newPassword) {
      const ok = await verifyPassword(data.currentPassword!, user.passwordHash);
      if (!ok) throw unauthorized('Current password is incorrect');
    }

    const patch: Record<string, unknown> = {};
    if (data.fullName) patch.fullName = data.fullName;
    if (data.email) patch.email = data.email;
    if (data.newPassword) {
      patch.passwordHash = await hashPassword(data.newPassword);
      patch.passwordChangedAt = new Date();
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: patch,
      select: { id: true, email: true, fullName: true, role: true },
    });

    void writeAudit({
      actorId: user.id,
      actorRole: user.role,
      action: data.newPassword ? 'auth.profile.password_changed' : 'auth.profile.updated',
      resource: `user:${user.id}`,
      requestId: req.requestId ?? null,
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
