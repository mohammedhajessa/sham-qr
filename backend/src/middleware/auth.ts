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
  } else if (typeof req.query.access_token === 'string' && req.query.access_token) {
    // EventSource cannot set custom headers, so SSE clients pass the token
    // via query string. Cookies are scoped to /auth, so we can't rely on them.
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
