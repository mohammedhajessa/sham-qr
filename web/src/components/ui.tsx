// Shared SmartAttend design-system atoms. Keep these pure/stateless.

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import ar from '../lib/ar.js';

// ─── Button ─────────────────────────────────────────────────
type BtnVariant = 'primary' | 'accent' | 'secondary' | 'danger-solid' | 'ghost';
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  full?: boolean;
}
export function Btn({ variant = 'primary', full, className = '', ...rest }: BtnProps) {
  const cls = `btn btn-${variant}${full ? ' btn-full' : ''} ${className}`.trim();
  return <button className={cls} {...rest} />;
}

// ─── Pill ────────────────────────────────────────────────────
type PillTone =
  | 'present' | 'absent' | 'flagged' | 'late'
  | 'live' | 'neutral' | 'created' | 'ended' | 'active';

export function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span className={`pill pill-${tone}`}>
      <span className="pill-dot" />
      {children}
    </span>
  );
}

export function statusPill(state: string) {
  const map: Record<string, PillTone> = {
    ACTIVE: 'active', CREATED: 'created', ENDED: 'ended',
    PRESENT: 'present', ABSENT: 'absent', FLAGGED: 'flagged',
  };
  const labels: Record<string, string> = {
    ACTIVE: ar.active,
    CREATED: 'قيد الإنشاء',
    ENDED: 'منتهية',
    PRESENT: ar.present,
    ABSENT: ar.absent,
    FLAGGED: ar.flagged,
  };
  return <Pill tone={map[state] ?? 'neutral'}>{labels[state] ?? state}</Pill>;
}

// ─── Score badge ─────────────────────────────────────────────
export function Score({ value }: { value: number }) {
  const cls = value >= 80 ? 'score-high' : value >= 60 ? 'score-mid' : 'score-low';
  return <span className={`score ${cls}`}>{value}</span>;
}

// ─── Avatar ──────────────────────────────────────────────────
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials}
    </div>
  );
}

// ─── Stat card ───────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: ReactNode;
  delta?: string;
  tone?: 'up' | 'down' | 'neutral';
}
export function StatCard({ label, value, delta, tone }: StatCardProps) {
  const deltaCls = tone === 'up' ? 'stat-delta-up' : tone === 'down' ? 'stat-delta-down' : '';
  return (
    <div className="stat-card">
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value">{value}</div>
      {delta && <div className={`stat-card-delta ${deltaCls}`}>{delta}</div>}
    </div>
  );
}

// ─── Loading spinner ─────────────────────────────────────────
export function Spinner({ size }: { size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'sm' ? 'sa-spinner sa-spinner-sm' : size === 'lg' ? 'sa-spinner sa-spinner-lg' : 'sa-spinner';
  return <span className={cls} role="status" aria-label="Loading" />;
}
