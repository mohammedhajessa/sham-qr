import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Rotating token engine.
 *
 * token = HMAC-SHA256(secret, sessionId + ":" + window)
 * where window = floor(now / WINDOW_MS).
 *
 * Server and clients derive the same token inside the same 10-second window.
 * Validation accepts the current and the previous window to tolerate clock skew
 * and the transit time between QR/sound capture and submission.
 */

export const WINDOW_MS = 10_000;

export function windowFor(timestampMs: number): number {
  return Math.floor(timestampMs / WINDOW_MS);
}

export function generateSessionSecret(): string {
  return randomBytes(32).toString('hex');
}

export function tokenFor(secret: string, sessionId: string, timestampMs: number): string {
  const win = windowFor(timestampMs);
  return createHmac('sha256', secret).update(`${sessionId}:${win}`).digest('hex');
}

export interface TokenPayload {
  qrPayload: string;
  soundToken: string;
  window: number;
  expiresAt: number;
}

/**
 * Build the payload for the current window.
 *
 * QR and sound currently share the same HMAC output, but we return them as
 * distinct fields so we can diverge later (e.g. truncate the 8-byte sound
 * token to fit the ggwave payload size).
 */
export function currentPayload(secret: string, sessionId: string, now = Date.now()): TokenPayload {
  const win = windowFor(now);
  const full = tokenFor(secret, sessionId, now);
  return {
    qrPayload: `${sessionId}.${win}.${full}`,
    // ggwave ULTRASOUND_FAST carries ~8 bytes → 16 hex chars.
    soundToken: full.slice(0, 16),
    window: win,
    expiresAt: (win + 1) * WINDOW_MS,
  };
}

export interface VerifyInput {
  secret: string;
  sessionId: string;
  qrPayload: string;
  soundToken?: string;
  now?: number;
  /** Accept N previous windows in addition to current. Default: 1. */
  tolerance?: number;
}

export interface VerifyResult {
  qrValid: boolean;
  soundValid: boolean;
  window: number | null;
}

export function verifySubmission({
  secret,
  sessionId,
  qrPayload,
  soundToken,
  now = Date.now(),
  tolerance = 1,
}: VerifyInput): VerifyResult {
  const parts = qrPayload.split('.');
  if (parts.length !== 3) return { qrValid: false, soundValid: false, window: null };
  const [sid, winStr, mac] = parts;
  if (sid !== sessionId) return { qrValid: false, soundValid: false, window: null };

  const claimedWindow = Number.parseInt(winStr!, 10);
  if (!Number.isFinite(claimedWindow)) {
    return { qrValid: false, soundValid: false, window: null };
  }

  const currentWindow = windowFor(now);
  const windowDiff = currentWindow - claimedWindow;
  if (windowDiff < 0 || windowDiff > tolerance) {
    return { qrValid: false, soundValid: false, window: claimedWindow };
  }

  const expected = tokenFor(secret, sessionId, claimedWindow * WINDOW_MS);
  const qrValid = safeEq(expected, mac!);
  const soundValid = soundToken ? safeEq(expected.slice(0, 16), soundToken) : false;

  return { qrValid, soundValid, window: claimedWindow };
}

function safeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}
