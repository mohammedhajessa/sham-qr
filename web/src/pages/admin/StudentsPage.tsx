import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { type Column } from '../../components/DataTable.js';
import Modal from '../../components/Modal.js';
import { Btn, Pill } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listStudents,
  createStudent,
  updateStudent,
  resetDeviceBinding,
  type AdminStudent,
} from '../../lib/api/admin.js';
import ar from '../../lib/ar.js';

const LEVELS = ['1', '2', '3', '4', '5', '6'];


export default function StudentsPage() {
  const [data, setData] = useState<AdminStudent[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminStudent | null>(null);
  const toast = useToast();
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    listStudents({ page, limit: 25, search: search || undefined })
      .then((r) => { setData(r.data); setTotal(r.total); setPages(r.pages); })
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);

  const resetDevice = async (s: AdminStudent) => {
    if (!confirm(ar.students.resetConfirm)) return;
    try {
      const r = await resetDeviceBinding(s.id);
      toast(r.hadBinding ? ar.students.resetDone : ar.students.resetNone, 'success');
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.reset, 'error');
    }
  };

  const columns: Column<AdminStudent>[] = [
    {
      key: 'uni',
      header: ar.students.universityNo,
      width: '130px',
      render: (s) => <span className="td-mono">{s.universityNumber}</span>,
    },
    {
      key: 'name',
      header: ar.users.fullName,
      render: (s) => (
        <div>
          <div style={{ fontWeight: 600 }}>{s.fullName}</div>
          <div className="td-muted" style={{ fontSize: 12 }}>{s.email}</div>
        </div>
      ),
    },
    {
      key: 'dept',
      header: `${ar.students.department} / ${ar.students.college}`,
      render: (s) => (
        <div>
          <div style={{ fontSize: 13 }}>{s.department ?? <span className="td-muted">—</span>}</div>
          {s.college && <div className="td-muted" style={{ fontSize: 11 }}>{s.college}</div>}
        </div>
      ),
    },
    {
      key: 'level',
      header: ar.students.level,
      width: '70px',
      render: (s) => s.level
        ? <Pill tone="neutral">{ar.students.year(s.level)}</Pill>
        : <span className="td-muted">—</span>,
    },
    { key: 'groups', header: ar.students.groups, width: '70px', render: (s) => s.groupsCount },
    {
      key: 'device',
      header: ar.students.deviceBound,
      width: '90px',
      render: (s) => s.deviceBound
        ? <Pill tone="present">{ar.students.bound}</Pill>
        : <Pill tone="neutral">{ar.students.notBound}</Pill>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="td-link" onClick={() => navigate(`/admin/students/${s.id}/schedule`)}>الجدول</button>
          <button className="td-link" onClick={() => setEditing(s)}>{ar.edit}</button>
          {s.deviceBound && (
            <button className="td-link" style={{ color: 'var(--sa-warning)' }} onClick={() => resetDevice(s)}>
              {ar.students.resetDevice}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">{ar.management}</div><h1>{ar.students.title}</h1></div>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.students.newStudent}</Btn>
      </div>
      <div className="shell-body">
        <div className="search-bar">
          <input
            className="form-input"
            placeholder="ابحث برقم الطالب أو الاسم أو البريد…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { setPage(1); load(); } }}
          />
          <Btn variant="secondary" onClick={() => { setPage(1); load(); }}>{ar.search}</Btn>
        </div>

        <DataTable
          columns={columns}
          rows={data}
          rowKey={(s) => s.id}
          loading={loading}
          page={page}
          pages={pages}
          total={total}
          onPageChange={setPage}
          emptyMessage="لا يوجد طلاب بعد."
        />
      </div>

      {creating && (
        <StudentFormModal
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); toast('تم إنشاء الطالب', 'success'); load(); }}
        />
      )}
      {editing && (
        <StudentFormModal
          student={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast('تم تحديث الطالب', 'success'); load(); }}
        />
      )}
    </>
  );
}

function StudentFormModal({
  student,
  onClose,
  onSaved,
}: {
  student?: AdminStudent;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [universityNumber, setUniversityNumber] = useState(student?.universityNumber ?? '');
  const [fullName, setFullName] = useState(student?.fullName ?? '');
  const [email, setEmail] = useState(student?.email ?? '');
  const [password, setPassword] = useState('');
  const [level, setLevel] = useState(student?.level ?? '');
  const [department, setDepartment] = useState(student?.department ?? '');
  const [college, setCollege] = useState(student?.college ?? '');
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    setErr(null);
    try {
      if (student) {
        const patch: Record<string, unknown> = {
          universityNumber: universityNumber || null,
          fullName,
          email,
          level: level || null,
          department: department || null,
          college: college || null,
        };
        if (password) patch.password = password;
        await updateStudent(student.id, patch);
      } else {
        await createStudent({
          universityNumber,
          fullName,
          email,
          password,
          level: level || undefined,
          department: department || undefined,
          college: college || undefined,
        });
      }
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : ar.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={student ? ar.students.editTitle : ar.students.newTitle}
      width={520}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>{ar.cancel}</Btn>
          <Btn variant="primary" onClick={submit} disabled={saving}>{saving ? ar.saving : ar.save}</Btn>
        </>
      }
    >
      <div className="form-field">
        <label className="form-label">{ar.students.universityNo}</label>
        <input className="form-input" value={universityNumber} onChange={(e) => setUniversityNumber(e.target.value)} placeholder="مثال: U202001" />
      </div>
      <div className="form-field">
        <label className="form-label">{ar.users.fullName}</label>
        <input className="form-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </div>
      <div className="form-field">
        <label className="form-label">{ar.users.email}</label>
        <input className="form-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        <div className="form-field">
          <label className="form-label">{ar.students.level}</label>
          <select className="form-input" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">—</option>
            {LEVELS.map((l) => <option key={l} value={l}>{ar.students.year(l)}</option>)}
          </select>
        </div>
        <div className="form-field" style={{ gridColumn: 'span 2' }}>
          <label className="form-label">{ar.students.department}</label>
          <input className="form-input" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="مثال: علوم الحاسب" />
        </div>
      </div>
      <div className="form-field">
        <label className="form-label">{ar.students.college}</label>
        <input className="form-input" value={college} onChange={(e) => setCollege(e.target.value)} placeholder="مثال: كلية الهندسة" />
      </div>
      <div className="form-field">
        <label className="form-label">{student ? ar.users.newPassword + ' (اتركه فارغاً للإبقاء)' : ar.users.password}</label>
        <input className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {err && <p className="form-error">{err}</p>}
    </Modal>
  );
}
