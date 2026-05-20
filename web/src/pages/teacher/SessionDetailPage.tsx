import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getSession } from '../../lib/api/sessions.js';
import type { SessionDetail } from '../../lib/api/types.js';
import { Avatar, Btn, Score, Spinner, statusPill } from '../../components/ui.js';

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getSession(id)
      .then(setSession)
      .catch((e) => setErr(e instanceof Error ? e.message : 'Load failed'));
  }, [id]);

  if (err) return <div className="shell-body"><p className="form-error">{err}</p></div>;
  if (!session) return <div className="shell-body" style={{ textAlign: 'center', padding: 32 }}><Spinner /></div>;

  const counts = {
    present: session.records.filter((r) => r.status === 'PRESENT').length,
    flagged: session.records.filter((r) => r.status === 'FLAGGED').length,
    absent: session.records.filter((r) => r.status === 'ABSENT').length,
  };

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">Session Detail</div>
          <h1>{session.group?.name}</h1>
          <p className="text-muted" style={{ margin: 0, fontSize: 13 }}>
            {session.classroom?.name} · {new Date(session.startAt).toLocaleString()}
          </p>
        </div>
        <Link to="/teacher/sessions"><Btn variant="secondary">← Back</Btn></Link>
      </div>
      <div className="shell-body">
        <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          <div className="stat-card" style={{ flex: 1, minWidth: 140 }}>
            <div className="stat-card-label">Present</div>
            <div className="stat-card-value">{counts.present}</div>
          </div>
          <div className="stat-card" style={{ flex: 1, minWidth: 140 }}>
            <div className="stat-card-label">Flagged</div>
            <div className="stat-card-value">{counts.flagged}</div>
          </div>
          <div className="stat-card" style={{ flex: 1, minWidth: 140 }}>
            <div className="stat-card-label">Absent</div>
            <div className="stat-card-value">{counts.absent}</div>
          </div>
        </div>

        <div className="sa-card">
          <h2>All records</h2>
          {session.records.length === 0
            ? <div className="empty-state" style={{ padding: '32px 16px' }}><div className="empty-state-icon">📋</div><div className="empty-state-title">No records for this session.</div></div>
            : <div className="table-responsive"><table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>QR/Sound</th>
                  <th>Distance</th>
                  <th>Score</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {session.records.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <Avatar name={r.fullName} size={28} />
                        <div>
                          <div style={{ fontWeight: 500 }}>{r.fullName}</div>
                          <div className="td-mono td-muted" style={{ fontSize: 11 }}>{r.universityNumber}</div>
                        </div>
                      </div>
                    </td>
                    <td className="td-mono">{new Date(r.submittedAt).toLocaleTimeString()}</td>
                    <td>{statusPill(r.status)}</td>
                    <td className="td-mono">{r.qrValid ? '✓QR' : '✗QR'} · {r.soundValid ? '✓S' : '✗S'}</td>
                    <td className="td-mono">
                      {typeof r.distanceMeters === 'number' ? `${Math.round(r.distanceMeters)} m` : '—'}
                    </td>
                    <td><Score value={r.verificationScore} /></td>
                    <td className="td-muted" style={{ fontSize: 12 }}>{r.reason ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          }
        </div>
      </div>
    </>
  );
}
