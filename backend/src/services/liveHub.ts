/**
 * In-process pub/sub hub for SSE attendance streams.
 * One topic per session id. Survives until the session ends and has no need
 * to be horizontally scaled for a graduation project; swap for Redis pub/sub
 * if running multiple API instances.
 */

type Listener = (message: LiveMessage) => void;

export interface RejectedPayload {
  studentId: string;
  universityNumber: string;
  fullName: string;
  reason: string;
  code: RejectionCode;
  submittedAt: string;
}

export type RejectionCode =
  | 'DEVICE_MISMATCH'
  | 'AUTH_REPLAY'
  | 'QR_INVALID'
  | 'NOT_ENROLLED'
  | 'SESSION_INACTIVE'
  | 'DUPLICATE';

export type LiveMessage =
  | { type: 'attendance'; record: unknown }
  | { type: 'rejected'; attempt: RejectedPayload }
  | { type: 'ended' };

class LiveHub {
  private topics = new Map<string, Set<Listener>>();

  subscribe(sessionId: string, listener: Listener): () => void {
    let set = this.topics.get(sessionId);
    if (!set) {
      set = new Set();
      this.topics.set(sessionId, set);
    }
    set.add(listener);
    return () => {
      set!.delete(listener);
      if (set!.size === 0) this.topics.delete(sessionId);
    };
  }

  broadcast(sessionId: string, message: LiveMessage) {
    const set = this.topics.get(sessionId);
    if (!set) return;
    for (const l of set) {
      try {
        l(message);
      } catch (err) {
        console.error('[liveHub] listener failed', err);
      }
    }
  }

  close(sessionId: string) {
    this.topics.delete(sessionId);
  }
}

export const liveHub = new LiveHub();
