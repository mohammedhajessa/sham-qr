import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, type AccessPayload, type Role } from '../services/auth.js';
import { forbidden, unauthorized } from '../lib/errors.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AccessPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  let token: string | undefined;
  if (header?.startsWith('Bearer ')) {
    token = header.slice('Bearer '.length);
  } else if (
    typeof req.query.access_token === 'string' &&
    req.query.access_token &&
    canUseQueryToken(req)
  ) {
    // EventSource cannot set custom headers, so selected SSE routes pass the
    // token via query string. Keep this escape hatch narrow to reduce token
    // leakage risk in URLs/logs.
    token = req.query.access_token;
  }
  if (!token) return next(unauthorized('Missing bearer token'));
  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch {
    return next(unauthorized('Invalid or expired token'));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
}

function canUseQueryToken(req: Request): boolean {
  if (req.method !== 'GET') return false;
  if (req.baseUrl !== '/sessions') return false;
  return /^\/[^/]+\/(qr-stream|live)$/.test(req.path);
}
