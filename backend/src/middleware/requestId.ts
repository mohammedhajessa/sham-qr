import type { RequestHandler } from 'express';
import { randomBytes } from 'node:crypto';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

/**
 * Attach a short unique id to every request and echo it back as x-request-id.
 * Used by the audit middleware and structured error responses so the same
 * id can be correlated across logs, audit rows, and client-side bug reports.
 */
export const requestId: RequestHandler = (req, res, next) => {
  const existing = req.headers['x-request-id'];
  const id = typeof existing === 'string' && existing.length > 0
    ? existing
    : randomBytes(9).toString('base64url');
  req.requestId = id;
  res.setHeader('x-request-id', id);
  next();
};
