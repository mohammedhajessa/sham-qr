import { useEffect, useState } from 'react';
import DataTable, { type Column } from '../../components/DataTable.js';
import Modal from '../../components/Modal.js';
import { Btn } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listCourses,
  getCoursesMeta,
  createCourse,
  updateCourse,
  deleteCourse,
} from '../../lib/api/admin.js';
import type { AdminCourse, CoursesMeta } from '../../lib/api/admin.js';

import ar from '../../lib/ar.js';

const SEMESTER_LABEL: Record<string, string> = { '1': ar.courses.semesters['1'], '2': ar.courses.semesters['2'], summer: ar.courses.semesters.summer };

export default function CoursesPage() {
  const [data, setData] = useState<AdminCourse[]>([]);
  const [meta, setMeta] = useState<CoursesMeta>({ colleges: [], departments: [] });
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminCourse | null>(null);
  const [filterCollege, setFilterCollege] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const toast = useToast();

  const load = () => {
    setLoading(true);
    listCourses({ college: filterCollege || undefined, department: filterDept || undefined, search: filterSearch || undefined })
      .then(setData)
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getCoursesMeta().then(setMeta).catch(() => {});
  }, []);

  useEffect(load, [filterCollege, filterDept, filterSearch]);

  const columns: Column<AdminCourse>[] = [
    {
      key: 'code',
      header: ar.courses.code,
      width: '100px',
      render: (c) => (
        <span className="td-mono" style={{ fontSize: 12, background: 'var(--sa-surface-2, #f1f5f9)', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}>
          {c.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: ar.courses.name,
      render: (c) => (
        <div>
          <div style={{ fontWeight: 600 }}>{c.name}</div>
          {c.description && <div style={{ fontSize: 11, color: 'var(--sa-fg-2)' }}>{c.description.length > 60 ? c.description.slice(0, 60) + '…' : c.description}</div>}
        </div>
      ),
    },
    {
      key: 'college',
      header: `${ar.courses.college} / ${ar.courses.department}`,
      render: (c) => (
        <div style={{ fontSize: 12 }}>
          {c.college && <div style={{ fontWeight: 500 }}>{c.college}</div>}
          {c.department && <div style={{ color: 'var(--sa-fg-2)' }}>{c.department}</div>}
          {!c.college && !c.department && <span className="td-muted">—</span>}
        </div>
      ),
    },
    {
      key: 'meta',
      header: `${ar.courses.creditHours} / ${ar.courses.semester}`,
      width: '110px',
      render: (c) => (
        <div style={{ fontSize: 12 }}>
          {c.creditHours != null && <div>{c.creditHours} س.</div>}
          {c.semester && <div style={{ color: 'var(--sa-fg-2)' }}>{SEMESTER_LABEL[c.semester] ?? c.semester}</div>}
          {c.creditHours == null && !c.semester && <span className="td-muted">—</span>}
        </div>
      ),
    },
    {
      key: 'groups',
      header: ar.groups.title,
      width: '70px',
      align: 'right',
      render: (c) => c._count.groups,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button className="td-link" onClick={() => setEditing(c)}>{ar.edit}</button>
          <button
            className="td-link"
            style={{ color: c._count.groups > 0 ? 'var(--sa-fg-3, #94a3b8)' : 'var(--sa-danger)', cursor: c._count.groups > 0 ? 'not-allowed' : 'pointer' }}
            title={c._count.groups > 0 ? ar.reassignOrRemoveFirst : undefined}
            onClick={async () => {
              if (c._count.groups > 0) return;
              if (!confirm(ar.courses.deleteConfirm(c.name, c.code))) return;
              try {
                await deleteCourse(c.id);
                toast(ar.courseDeleted, 'success');
                load();
              } catch (e) {
                toast(e instanceof Error ? e.message : ar.deleteFailed, 'error');
              }
            }}
          >
            {ar.delete}
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">{ar.management}</div>
          <h1>{ar.courses.title}</h1>
        </div>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.courses.newCourse}</Btn>
      </div>
      <div className="shell-body">
        {/* Filter toolbar */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
          <input
            className="form-input"
            placeholder={ar.courses.searchPlaceholder}
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
          />
          <select className="form-input" value={filterCollege} onChange={(e) => setFilterCollege(e.target.value)}>
            <option value="">{ar.courses.allColleges}</option>
            {meta.colleges.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="form-input" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="">{ar.courses.allDepts}</option>
            {meta.departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <DataTable columns={columns} rows={data} rowKey={(c) => c.id} loading={loading} emptyMessage={ar.noCourses} />
      </div>
      {creating && (
        <CourseFormModal
          meta={meta}
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); toast(ar.courseCreated, 'success'); load(); getCoursesMeta().then(setMeta).catch(() => {}); }}
        />
      )}
      {editing && (
        <CourseFormModal
          course={editing}
          meta={meta}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast(ar.courseUpdated, 'success'); load(); getCoursesMeta().then(setMeta).catch(() => {}); }}
        />
      )}
    </>
  );
}

function CourseFormModal({
  course,
  meta,
  onClose,
  onSaved,
}: {
  course?: AdminCourse;
  meta: CoursesMeta;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name,        setName]        = useState(course?.name ?? '');
  const [code,        setCode]        = useState(course?.code ?? '');
  const [description, setDescription] = useState(course?.description ?? '');
  const [college,     setCollege]     = useState(course?.college ?? '');
  const [department,  setDepartment]  = useState(course?.department ?? '');
  const [creditHours, setCreditHours] = useState(course?.creditHours != null ? String(course.creditHours) : '');
  const [semester,    setSemester]    = useState(course?.semester ?? '');
  const [err,         setErr]         = useState<string | null>(null);
  const [saving,      setSaving]      = useState(false);

  const submit = async () => {
    const errs: string[] = [];
    if (!name.trim()) errs.push(ar.courseNameRequired);
    if (!code.trim()) errs.push(ar.courseCodeRequired);
    if (creditHours && (isNaN(Number(creditHours)) || Number(creditHours) < 1 || Number(creditHours) > 20))
      errs.push('الساعات المعتمدة يجب أن تكون بين 1 و20');
    if (errs.length > 0) { setErr(errs.join(' · ')); return; }

    setSaving(true);
    setErr(null);
    try {
      const payload = {
        name:        name.trim(),
        code:        code.trim().toUpperCase(),
        description: description.trim() || undefined,
        college:     college.trim()     || undefined,
        department:  department.trim()  || undefined,
        creditHours: creditHours        ? Number(creditHours) : undefined,
        semester:    semester           || undefined,
      };
      if (course) await updateCourse(course.id, payload);
      else await createCourse(payload);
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
      title={course ? ar.editCourse : ar.newCourse}
      width={540}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>{ar.cancel}</Btn>
          <Btn variant="primary" onClick={submit} disabled={saving}>{saving ? ar.saving : ar.save}</Btn>
        </>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
        <div className="form-field">
          <label className="form-label">{ar.courses.name} <span style={{ color: 'var(--sa-danger)' }}>*</span></label>
          <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: قواعد البيانات" />
        </div>
        <div className="form-field">
          <label className="form-label">{ar.courses.code} <span style={{ color: 'var(--sa-danger)' }}>*</span></label>
          <input className="form-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="مثال: CS301" style={{ fontFamily: 'var(--sa-font-mono)', textTransform: 'uppercase' }} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="form-field">
          <label className="form-label">{ar.courses.college}</label>
          <input className="form-input" list="college-list" value={college} onChange={(e) => setCollege(e.target.value)} placeholder="مثال: كلية الهندسة" />
          <datalist id="college-list">
            {meta.colleges.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div className="form-field">
          <label className="form-label">{ar.courses.department}</label>
          <input className="form-input" list="dept-list" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="مثال: علوم الحاسب" />
          <datalist id="dept-list">
            {meta.departments.map((d) => <option key={d} value={d} />)}
          </datalist>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="form-field">
          <label className="form-label">{ar.courses.creditHours}</label>
          <input className="form-input" type="number" min={1} max={20} value={creditHours}
            onChange={(e) => setCreditHours(e.target.value)} placeholder={ar.courses.creditsHint} />
        </div>
        <div className="form-field">
          <label className="form-label">{ar.courses.semester}</label>
          <select className="form-input" value={semester} onChange={(e) => setSemester(e.target.value)}>
            <option value="">{ar.courses.anyTerm}</option>
            <option value="1">{ar.courses.semesters['1']}</option>
            <option value="2">{ar.courses.semesters['2']}</option>
            <option value="summer">{ar.courses.semesters.summer}</option>
          </select>
        </div>
      </div>
      <div className="form-field">
        <label className="form-label">{ar.courses.description} {ar.optional}</label>
        <textarea className="form-input" value={description} onChange={(e) => setDescription(e.target.value)}
          rows={3} placeholder="وصف مختصر للمادة…" style={{ resize: 'vertical' }} />
      </div>
      {err && <p className="form-error">{err}</p>}
    </Modal>
  );
}
