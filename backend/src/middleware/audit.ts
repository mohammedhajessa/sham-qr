import type { RequestHandler } from 'express';
import { writeAudit } from '../services/audit.js';

/**
 * Log admin mutations (POST/PATCH/DELETE under /admin/*) to the AuditLog table
 * after the response is sent. Read-only verbs are skipped. Action name is
 * derived from method + path (e.g. `admin.users.create`).
 */
export const auditAdmin: RequestHandler = (req, res, next) => {
  const verb = req.method;
  if (verb !== 'POST' && verb !== 'PATCH' && verb !== 'DELETE') return next();

  res.on('finish', () => {
    if (res.statusCode >= 400) return; // Skip failed mutations.
    const action = deriveAction(verb, req.baseUrl + req.path);
    void writeAudit({
      actorId: req.user?.sub ?? null,
      actorRole: req.user?.role ?? null,
      action,
      resource: (req.baseUrl + req.path).replace(/^\/+/, ''),
      metadata: safeBody(req.body),
      requestId: req.requestId ?? null,
    });
  });
  next();
};

function deriveAction(verb: string, urlPath: string): string {
  // /admin/users/:id → admin.users.update (PATCH) | admin.users.delete (DELETE)
  // /admin/users     → admin.users.create (POST)
  const clean = urlPath.replace(/^\/+/, '').replace(/\/[a-z0-9_-]{10,}$/i, '');
  const parts = clean.split('/').filter(Boolean);
  const verbMap: Record<string, string> = {
    POST: 'create',
    PATCH: 'update',
    DELETE: 'delete',
  };
  return [...parts, verbMap[verb] ?? verb.toLowerCase()].join('.');
}

function safeBody(body: unknown): Record<string, unknown> | null {
  if (!body || typeof body !== 'object') return null;
  const clone: Record<string, unknown> = { ...(body as Record<string, unknown>) };
  // Denylist by key pattern: anything credential/secret-like is redacted so
  // future sensitive fields don't leak into the append-only audit log.
  const SENSITIVE = /password|hash|secret|token|key/i;
  for (const k of Object.keys(clone)) {
    if (SENSITIVE.test(k)) clone[k] = '[redacted]';
  }
  return clone;
}
