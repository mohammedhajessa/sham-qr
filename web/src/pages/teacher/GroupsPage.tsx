import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listMyGroups } from '../../lib/api/teacher.js';
import { listSessions } from '../../lib/api/sessions.js';
import type { SessionListItem, TeacherGroup } from '../../lib/api/types.js';
import { Btn, Pill, Spinner } from '../../components/ui.js';
import * as Icons from '../../components/Icons.js';
import ar from '../../lib/ar.js';

interface GroupStats {
  group: TeacherGroup;
  liveSessionId: string | null;
  lastSessionAt: string | null;
  totalSessions: number;
}

export default function TeacherGroupsPage() {
  const [stats, setStats] = useState<GroupStats[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listMyGroups(), listSessions()])
      .then(([groups, sessions]) => setStats(groups.map((g) => computeStats(g, sessions))))
      .catch((e) => setErr(e instanceof Error ? e.message : ar.loadFailed));
  }, []);

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">{ar.users.roles.TEACHER}</div><h1>مجموعاتي</h1></div>
        <Link to="/teacher/sessions/new">
          <Btn variant="accent">
            <Icons.Plus size={15} />
            جلسة جديدة
          </Btn>
        </Link>
      </div>

      <div className="shell-body">
        {err && <p className="form-error">{err}</p>}

        {!stats && !err && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}><Spinner /></div>
        )}

        {stats && stats.length === 0 && (
          <div className="sa-card empty-state">
            <div className="empty-state-icon"><Icons.Layers size={24} /></div>
            <div className="empty-state-title">لا توجد مجموعات مسندة</div>
            <p className="empty-state-sub">سيقوم المدير بإسناد المجموعات إلى حسابك.</p>
          </div>
        )}

        {stats && stats.length > 0 && (
          <div className="group-card-grid">
            {stats.map(({ group, liveSessionId, lastSessionAt, totalSessions }) => (
              <div key={group.id} className="sa-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Card header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div style={{
                      width: 36, height: 36,
                      borderRadius: 'var(--sa-radius-sm)',
                      background: liveSessionId ? 'var(--sa-accent-soft)' : 'var(--sa-primary-soft)',
                      color: liveSessionId ? 'var(--sa-accent)' : 'var(--sa-primary)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <Icons.Layers size={16} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h2 style={{ margin: 0, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {group.name}
                      </h2>
                    </div>
                  </div>
                  {liveSessionId && <Pill tone="live"><Icons.Radio size={9} style={{ marginRight: 2 }} />مباشر</Pill>}
                </div>

                {/* Meta row */}
                <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--sa-fg-2)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Icons.GraduationCap size={12} />
                    {group._count.students} طالب
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Icons.Clock size={12} />
                    {totalSessions > 0
                      ? `${totalSessions} جلسة`
                      : ar.noSessions
                    }
                  </span>
                </div>

                {lastSessionAt && (
                  <div style={{ fontSize: 11, color: 'var(--sa-fg-3)', fontFamily: 'var(--sa-font-mono)' }}>
                    آخر جلسة: {new Date(lastSessionAt).toLocaleDateString('ar-SY', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                )}

                {/* Divider */}
                <div style={{ height: 1, background: 'var(--sa-border)', margin: '0 -24px' }} />

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  {liveSessionId
                    ? (
                      <Link to={`/teacher/sessions/${liveSessionId}/live`} style={{ flex: 1 }}>
                        <Btn variant="accent" full>
                          <Icons.Radio size={14} />
                          فتح المباشر
                        </Btn>
                      </Link>
                    )
                    : (
                      <Link to={`/teacher/sessions/new?groupId=${group.id}`} style={{ flex: 1 }}>
                        <Btn variant="primary" full>
                          <Icons.Play size={14} />
                          بدء جلسة
                        </Btn>
                      </Link>
                    )
                  }
                  <Link to="/teacher/sessions">
                    <Btn variant="secondary">
                      <Icons.Clock size={14} />
                    </Btn>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function computeStats(group: TeacherGroup, sessions: SessionListItem[]): GroupStats {
  const forGroup = sessions.filter((s) => s.groupId === group.id);
  const live = forGroup.find((s) => s.state === 'ACTIVE');
  const last = forGroup[0]?.startAt ?? null;
  return {
    group,
    liveSessionId: live?.id ?? null,
    lastSessionAt: last,
    totalSessions: forGroup.length,
  };
}
