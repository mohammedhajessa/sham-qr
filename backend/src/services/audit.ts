import { prisma } from '../lib/prisma.js';

export interface AuditEntry {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  resource?: string | null;
  metadata?: Record<string, unknown> | null;
  requestId?: string | null;
}

/**
 * Fire-and-forget audit log writer. Never throws — audit failures must not
 * break the foreground request. Used by the audit middleware and directly
 * from the verification pipeline for rejected attempts.
 */
export async function writeAudit(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorRole: entry.actorRole ?? null,
        action: entry.action,
        resource: entry.resource ?? null,
        metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
        requestId: entry.requestId ?? null,
      },
    });
  } catch (err) {
    console.error('[audit] write failed', err);
  }
}
