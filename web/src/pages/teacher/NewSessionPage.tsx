import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { listClassrooms, listMyGroups } from '../../lib/api/teacher.js';
import { createSession } from '../../lib/api/sessions.js';
import { ApiError } from '../../lib/api/client.js';
import type { Classroom, TeacherGroup } from '../../lib/api/types.js';
import { Btn } from '../../components/ui.js';
import ar from '../../lib/ar.js';

export default function NewSessionPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [rooms, setRooms] = useState<Classroom[]>([]);
  const [groupId, setGroupId] = useState('');
  const [classroomId, setClassroomId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listMyGroups(), listClassrooms()])
      .then(([g, r]) => {
        setGroups(g);
        setRooms(r);
        if (g[0]) setGroupId(g[0].id);
        if (r[0]) setClassroomId(r[0].id);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : ar.loadFailed))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const s = await createSession({ groupId, classroomId });
      navigate(`/teacher/sessions/${s.id}/live`, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'فشل إنشاء الجلسة');
      setBusy(false);
    }
  };

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">{ar.users.roles.TEACHER}</div>
          <h1>جلسة جديدة</h1>
        </div>
      </div>

      <div className="shell-body">
        {loading && <p className="text-muted">{ar.loading}</p>}
        {!loading && error && <p className="form-error">{error}</p>}
        {!loading && groups.length === 0 && !error && (
          <div className="sa-card sa-card-form">
            <p className="text-muted">لا توجد مجموعات مسندة إليك. اطلب من المدير إسناد مجموعة أولاً.</p>
          </div>
        )}
        {!loading && groups.length > 0 && (
          <form onSubmit={submit} className="sa-card sa-card-form">
            <div className="form-field">
              <label className="form-label">{ar.groups.title}</label>
              <select
                className="form-input"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                required
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} · {g._count.students} طالب
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">{ar.classrooms.title}</label>
              <select
                className="form-input"
                value={classroomId}
                onChange={(e) => setClassroomId(e.target.value)}
                required
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · السعة {r.capacity}
                  </option>
                ))}
              </select>
            </div>
            {error && <p className="form-error">{error}</p>}
            <Btn type="submit" variant="accent" full disabled={busy}>
              {busy ? 'جارٍ الإنشاء…' : 'إنشاء وبدء الجلسة'}
            </Btn>
          </form>
        )}
      </div>
    </>
  );
}
