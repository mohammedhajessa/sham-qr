import { prisma } from '../lib/prisma.js';

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // hourly
const RETENTION_MS = 24 * 60 * 60 * 1000; // keep 24h of nonces

let timer: ReturnType<typeof setInterval> | null = null;

export function startNonceCleanup(): void {
  if (timer) return;
  timer = setInterval(sweep, CLEANUP_INTERVAL_MS);
  // Unref so the timer does not keep the process alive during tests.
  timer.unref?.();
}

export function stopNonceCleanup(): void {
  if (timer) clearInterval(timer);
  timer = null;
}

async function sweep(): Promise<void> {
  try {
    const cutoff = new Date(Date.now() - RETENTION_MS);
    await prisma.submissionNonce.deleteMany({ where: { consumedAt: { lt: cutoff } } });
  } catch (err) {
    console.error('[nonceCleanup] sweep failed', err);
  }
}
