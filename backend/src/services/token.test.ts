import { describe, it, expect } from 'vitest';
import {
  WINDOW_MS,
  currentPayload,
  generateSessionSecret,
  tokenFor,
  verifySubmission,
  windowFor,
} from './token.js';

describe('token engine', () => {
  const sessionId = 'sess_test_123';
  const secret = generateSessionSecret();

  it('produces deterministic tokens for the same window', () => {
    const now = 1_700_000_000_000;
    expect(tokenFor(secret, sessionId, now)).toBe(tokenFor(secret, sessionId, now + 1));
  });

  it('rotates tokens across windows', () => {
    const now = 1_700_000_000_000;
    const a = tokenFor(secret, sessionId, now);
    const b = tokenFor(secret, sessionId, now + WINDOW_MS);
    expect(a).not.toBe(b);
  });

  it('accepts a submission from the current window', () => {
    const now = Date.now();
    const payload = currentPayload(secret, sessionId, now);
    const result = verifySubmission({
      secret,
      sessionId,
      qrPayload: payload.qrPayload,
      soundToken: payload.soundToken,
      now,
    });
    expect(result.qrValid).toBe(true);
    expect(result.soundValid).toBe(true);
  });

  it('accepts a submission from the previous window (within tolerance)', () => {
    const now = Date.now();
    const payload = currentPayload(secret, sessionId, now - WINDOW_MS);
    const result = verifySubmission({
      secret,
      sessionId,
      qrPayload: payload.qrPayload,
      soundToken: payload.soundToken,
      now,
    });
    expect(result.qrValid).toBe(true);
    expect(result.soundValid).toBe(true);
  });

  it('rejects a submission older than tolerance', () => {
    const now = Date.now();
    const payload = currentPayload(secret, sessionId, now - WINDOW_MS * 3);
    const result = verifySubmission({
      secret,
      sessionId,
      qrPayload: payload.qrPayload,
      now,
    });
    expect(result.qrValid).toBe(false);
  });

  it('rejects a payload with a tampered MAC', () => {
    const now = Date.now();
    const payload = currentPayload(secret, sessionId, now);
    const [sid, win, mac] = payload.qrPayload.split('.');
    // Flip last byte: if it ends 'ff' use '00', otherwise use 'ff' — guarantees the tamper differs
    const lastByte = mac!.slice(-2).toLowerCase();
    const tamperedByte = lastByte === 'ff' ? '00' : 'ff';
    const tampered = `${sid}.${win}.${mac!.slice(0, -2)}${tamperedByte}`;
    const result = verifySubmission({ secret, sessionId, qrPayload: tampered, now });
    expect(result.qrValid).toBe(false);
  });

  it('rejects a payload for a different session id', () => {
    const now = Date.now();
    const payload = currentPayload(secret, sessionId, now);
    const result = verifySubmission({
      secret,
      sessionId: 'sess_other',
      qrPayload: payload.qrPayload,
      now,
    });
    expect(result.qrValid).toBe(false);
  });

  it('reports qr-only when sound token is missing', () => {
    const now = Date.now();
    const payload = currentPayload(secret, sessionId, now);
    const result = verifySubmission({
      secret,
      sessionId,
      qrPayload: payload.qrPayload,
      now,
    });
    expect(result.qrValid).toBe(true);
    expect(result.soundValid).toBe(false);
  });

  it('windowFor advances every WINDOW_MS ms', () => {
    expect(windowFor(10_000) - windowFor(0)).toBe(1);
    expect(windowFor(19_999) - windowFor(10_000)).toBe(0);
  });
});
