import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listSessions } from '../../lib/api/sessions.js';
import { ApiError } from '../../lib/api/client.js';
import type { SessionListItem } from '../../lib/api/types.js';
import { Btn, statusPill, Score, Spinner } from '../../components/ui.js';
import ar from '../../lib/ar.js';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((e) => setError(e instanceof ApiError ? e.message : ar.loadFailed));
  }, []);

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">{ar.users.roles.TEACHER}</div>
          <h1>{ar.mySessionsTitle}</h1>
        </div>
        <div className="shell-actions">
          <Link to="/teacher/sessions/new">
            <Btn variant="accent">+ جلسة جديدة</Btn>
          </Link>
        </div>
      </div>

      <div className="shell-body">
        {error && <p className="form-error">{error}</p>}
        {!sessions && !error && <div style={{ padding: 32, textAlign: 'center' }}><Spinner /></div>}
        {sessions && sessions.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">{ar.noSessions}</div>
            <div className="empty-state-sub">{ar.createFirst}</div>
            <Link to="/teacher/sessions/new" style={{ marginTop: 16 }}>
              <Btn variant="primary">{ar.createSession}</Btn>
            </Link>
          </div>
        )}
        {sessions && sessions.length > 0 && (
          <div className="table-responsive">
            <table className="data-table">
            <thead>
              <tr>
                <th>{ar.groups.title}</th>
                <th>{ar.classrooms.title}</th>
                <th>{ar.classrooms.status}</th>
                <th>وقت البدء</th>
                <th>السجلات</th>
                <th>متوسط الدرجة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500 }}>{s.group.name}</td>
                  <td className="td-muted">{s.classroom.name}</td>
                  <td>{statusPill(s.state)}</td>
                  <td className="td-mono">{new Date(s.startAt).toLocaleDateString('ar-SY')} {new Date(s.startAt).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="td-mono">{s._count.records}</td>
                  <td>—</td>
                  <td className="td-action">
                    <Link to={`/teacher/sessions/${s.id}/live`} className="td-link">
                      فتح ←
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
