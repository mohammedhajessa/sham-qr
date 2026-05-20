import { useEffect, useState } from 'react';
import { StatCard, Pill } from '../../components/ui.js';
import AttendanceTrendChart, { type TrendPoint } from '../../components/AttendanceTrendChart.js';
import * as Icons from '../../components/Icons.js';
import {
  getOverview,
  getAttendanceTrend,
  listAudit,
  type OverviewStats,
  type AuditEntry,
} from '../../lib/api/stats.js';
import ar from '../../lib/ar.js';

function actionColor(action: string): string {
  if (action.startsWith('auth.login.fail') || action.includes('reject')) return 'var(--sa-danger)';
  if (action.startsWith('attendance')) return 'var(--sa-success)';
  if (action.startsWith('admin.users')) return 'var(--sa-primary)';
  if (action.startsWith('admin.students')) return 'var(--sa-accent)';
  if (action.startsWith('session')) return 'var(--sa-warning)';
  return 'var(--sa-fg-3)';
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const STAT_ICONS = [
    { label: ar.dashboard.totalStudents,  icon: Icons.GraduationCap, key: 'totalStudents' as const,    bg: 'var(--sa-accent-soft)',   color: 'var(--sa-accent)' },
    { label: ar.dashboard.totalTeachers,  icon: Icons.Users,         key: 'totalTeachers' as const,    bg: 'var(--sa-primary-soft)',  color: 'var(--sa-primary)' },
    { label: ar.nav.classrooms,           icon: Icons.Building,      key: 'totalClassrooms' as const,  bg: 'var(--sa-warning-soft)',  color: 'var(--sa-warning)' },
    { label: ar.dashboard.totalGroups,    icon: Icons.Layers,        key: 'totalGroups' as const,      bg: 'var(--sa-success-soft)',  color: 'var(--sa-success)' },
    { label: 'جلسات اليوم',               icon: Icons.Activity,      key: 'sessionsToday' as const,    bg: 'var(--sa-accent-soft)',   color: 'var(--sa-accent)' },
    { label: 'متوسط الحضور',              icon: Icons.TrendingUp,    key: 'avgAttendancePct' as const, bg: 'var(--sa-success-soft)',  color: 'var(--sa-success)' },
  ];

  useEffect(() => {
    let cancelled = false;
    Promise.all([getOverview(), getAttendanceTrend(14), listAudit(10)])
      .then(([o, t, a]) => {
        if (cancelled) return;
        setOverview(o);
        setTrend(t);
        setAudit(a);
      })
      .catch((e) => !cancelled && setErr(e instanceof Error ? e.message : 'Load failed'));
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">نظرة عامة</div>
          <h1>{ar.dashboard.title}</h1>
        </div>
        {overview && overview.activeSessions > 0 && (
          <Pill tone="live">
            <Icons.Radio size={11} style={{ marginLeft: 4 }} />
            {overview.activeSessions} جلسة مباشرة
          </Pill>
        )}
      </div>

      <div className="shell-body">
        {err && <p className="form-error">{err}</p>}

        {/* Stat grid */}
        <div className="stat-grid">
          {STAT_ICONS.map(({ label, icon: Icon, key, bg, color }) => {
            const raw = overview?.[key] ?? null;
            const value = key === 'avgAttendancePct' && raw !== null ? `${raw}%` : raw ?? '—';
            const tone = key === 'avgAttendancePct'
              ? (raw !== null && (raw as number) >= 80 ? 'up' : 'down')
              : undefined;
            return (
              <div key={label} className="stat-card">
                <div className="stat-card-header">
                  <span className="stat-card-label">{label}</span>
                  <div className="stat-card-icon" style={{ background: bg, color }}>
                    <Icon size={15} />
                  </div>
                </div>
                <div className="stat-card-value">{value}</div>
                {tone && (
                  <div className={`stat-card-delta stat-delta-${tone}`}>
                    {tone === 'up' ? '↑ جيد' : '↓ يحتاج متابعة'}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="dashboard-grid">
          {/* Trend chart */}
          <div className="sa-card">
            <div className="section-title">
              <div className="section-title-icon accent"><Icons.BarChart size={14} /></div>
              الحضور — آخر 14 يوماً
            </div>
            <AttendanceTrendChart data={trend} />
          </div>

          {/* Activity feed */}
          <div className="sa-card">
            <div className="section-title">
              <div className="section-title-icon"><Icons.Activity size={14} /></div>
              النشاط الأخير
            </div>
            {audit.length === 0
              ? (
                <div className="empty-state" style={{ padding: '32px 16px' }}>
                  <div className="empty-state-icon"><Icons.FileText size={22} /></div>
                  <div className="empty-state-title">لا يوجد نشاط حتى الآن</div>
                </div>
              )
              : audit.map((a) => (
                <div key={a.id} className="activity-item">
                  <div className="activity-dot" style={{ background: actionColor(a.action) }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="activity-action">{a.action.replace(/\./g, ' › ')}</div>
                    <div className="activity-meta">
                      {a.resource ? `${a.resource} · ` : ''}{new Date(a.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </>
  );
}
