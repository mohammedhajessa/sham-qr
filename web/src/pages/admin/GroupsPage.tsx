import { useEffect, useRef, useState } from 'react';
import DataTable, { type Column } from '../../components/DataTable.js';
import Modal from '../../components/Modal.js';
import { Btn, Spinner } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listGroups,
  createGroup,
  updateGroup,
  listGroupStudents,
  addGroupStudents,
  removeGroupStudent,
  enrollPreview,
  listStudents,
  getStudentMeta,
  listUsers,
  listCourses,
  replaceGroupSchedules,
  type AdminGroup,
  type AdminUser,
  type AdminStudent,
  type GroupStudent,
  type StudentMeta,
  type EnrollPreviewRow,
  type EnrollPreviewResponse,
  type AdminCourse,
  type PagedResponse,
} from '../../lib/api/admin.js';
import { fileToBase64 } from '../../lib/api/import.js';
import ar from '../../lib/ar.js';

const PAGE_SIZE = 20;

export default function GroupsPage() {
  const [paged, setPaged]     = useState<PagedResponse<AdminGroup> | null>(null);
  const [page, setPage]       = useState(1);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing]   = useState<AdminGroup | null>(null);
  const [detail, setDetail]     = useState<AdminGroup | null>(null);

  // Filters
  const [courses,      setCourses]      = useState<AdminCourse[]>([]);
  const [teachers,     setTeachers]     = useState<AdminUser[]>([]);
  const [filterCourse, setFilterCourse] = useState('');
  const [filterTeacher,setFilterTeacher]= useState('');
  const [filterType,   setFilterType]   = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useToast();

  const load = (p = page) => {
    setLoading(true);
    listGroups({
      page: p, limit: PAGE_SIZE,
      courseId:  filterCourse  || undefined,
      teacherId: filterTeacher || undefined,
      groupType: (filterType as 'theoretical' | 'practical') || undefined,
      search:    filterSearch  || undefined,
    })
      .then(setPaged)
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  // Load filter options once
  useEffect(() => {
    listCourses().then(setCourses).catch(() => {});
    listUsers({ role: 'TEACHER', limit: 200 }).then((r) => setTeachers(r.data)).catch(() => {});
  }, []);

  // Reload when filters or page change (search is debounced)
  useEffect(() => { load(page); }, [filterCourse, filterTeacher, filterType, page]);

  const onSearchChange = (v: string) => {
    setFilterSearch(v);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setPage(1); load(1); }, 300);
  };

  const rows = paged?.data ?? [];
  const total = paged?.total ?? 0;

  const columns: Column<AdminGroup>[] = [
    {
      key: 'name',
      header: ar.groups.courseGroup,
      render: (g) => (
        <div>
          {g.course && (
            <span style={{ fontFamily: 'var(--sa-font-mono)', fontSize: 11, fontWeight: 700,
              background: 'var(--sa-surface-2, #f1f5f9)', padding: '1px 6px', borderRadius: 4,
              marginBottom: 2, display: 'inline-block' }}>
              {g.course.code}
            </span>
          )}
          <div style={{ fontWeight: 600 }}>{g.name}</div>
        </div>
      ),
    },
    {
      key: 'schedule',
      header: ar.groups.schedule,
      render: (g) => g.schedules && g.schedules.length > 0
        ? <span style={{ fontSize: 12, color: 'var(--sa-fg-2)' }}>
            {g.schedules.map((s) => `${s.dayOfWeek} ${s.startTime}`).join(', ')}
          </span>
        : <span className="td-muted">—</span>,
    },
    { key: 'teacher', header: ar.groups.teacher, render: (g) => g.teacher?.fullName ?? '—' },
    {
      key: 'students',
      header: ar.groups.students,
      render: (g) => (
        <span>
          {g._count.students}
          {g.maxStudents != null && <span style={{ color: 'var(--sa-fg-2)', fontSize: 12 }}> / {g.maxStudents}</span>}
        </span>
      ),
    },
    { key: 'created', header: ar.created, render: (g) => new Date(g.createdAt).toLocaleDateString('ar-SY') },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (g) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button className="td-link" onClick={() => setDetail(g)}>{ar.view}</button>
          <button className="td-link" onClick={() => setEditing(g)}>{ar.edit}</button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">{ar.management}</div><h1>{ar.groups.title}</h1></div>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.groups.newGroup}</Btn>
      </div>
      <div className="shell-body">
        {/* Filter toolbar */}
        <div className="filter-bar">
          <input className="form-input" placeholder={ar.groups.searchPlaceholder} value={filterSearch} onChange={(e) => onSearchChange(e.target.value)} />
          <select className="form-input" value={filterCourse} onChange={(e) => { setFilterCourse(e.target.value); setPage(1); }}>
            <option value="">{ar.groups.allCourses}</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
          <select className="form-input" value={filterTeacher} onChange={(e) => { setFilterTeacher(e.target.value); setPage(1); }}>
            <option value="">{ar.groups.allTeachers}</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
          </select>
          <select className="form-input" value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }}>
            <option value="">{ar.groups.allTypes}</option>
            <option value="theoretical">{ar.groups.types.theoretical}</option>
            <option value="practical">{ar.groups.types.practical}</option>
          </select>
        </div>
        {(filterCourse || filterTeacher || filterType || filterSearch) && (
          <div className="filter-bar-actions">
            {(filterCourse || filterTeacher || filterType) && (
              <>
                {filterCourse && <span className="filter-badge">{courses.find((c) => c.id === filterCourse)?.code ?? filterCourse}<button className="filter-badge-remove" onClick={() => { setFilterCourse(''); setPage(1); }}>×</button></span>}
                {filterTeacher && <span className="filter-badge">{teachers.find((t) => t.id === filterTeacher)?.fullName ?? filterTeacher}<button className="filter-badge-remove" onClick={() => { setFilterTeacher(''); setPage(1); }}>×</button></span>}
                {filterType && <span className="filter-badge">{ar.groups.types[filterType as keyof typeof ar.groups.types] ?? filterType}<button className="filter-badge-remove" onClick={() => { setFilterType(''); setPage(1); }}>×</button></span>}
              </>
            )}
            <button className="filter-clear-btn" onClick={() => { setFilterCourse(''); setFilterTeacher(''); setFilterType(''); setFilterSearch(''); setPage(1); }}>{ar.clearFilters ?? 'مسح الكل'}</button>
          </div>
        )}
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(g) => g.id}
          loading={loading}
          emptyMessage={ar.noGroups}
          page={page}
          pages={paged?.pages ?? 1}
          total={total}
          onPageChange={(p) => setPage(p)}
        />
      </div>
      {creating && (
        <GroupFormModal onClose={() => setCreating(false)} onSaved={() => { setCreating(false); toast(ar.groupCreated, 'success'); load(); }} />
      )}
      {editing && (
        <GroupFormModal group={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); toast(ar.groupUpdated, 'success'); load(); }} />
      )}
      {detail && (
        <GroupDetailModal group={detail} onClose={() => { setDetail(null); load(); }} />
      )}
    </>
  );
}

type DraftSchedule = { key: number; dayOfWeek: string; startTime: string; endTime: string };
const DAYS = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'];
let _slotKey = 0;

function GroupFormModal({
  group,
  onClose,
  onSaved,
}: {
  group?: AdminGroup;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [courseId,    setCourseId]    = useState(group?.courseId ?? '');
  const [name,        setName]        = useState(group?.name ?? '');
  const [teacherId,   setTeacherId]   = useState(group?.teacherId ?? '');
  const [groupType,   setGroupType]   = useState(group?.groupType ?? '');
  const [groupNumber, setGroupNumber] = useState(group?.groupNumber ?? '');
  const [maxStudents, setMaxStudents] = useState(group?.maxStudents != null ? String(group.maxStudents) : '');
  const [teachers,    setTeachers]    = useState<AdminUser[]>([]);
  const [courses,     setCourses]     = useState<AdminCourse[]>([]);
  const [schedules,   setSchedules]   = useState<DraftSchedule[]>(
    () => (group?.schedules ?? []).map((s) => ({ key: ++_slotKey, dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime }))
  );
  const [err,         setErr]         = useState<string | null>(null);
  const [saving,      setSaving]      = useState(false);
  const toast = useToast();

  useEffect(() => {
    listUsers({ role: 'TEACHER', limit: 100 }).then((r) => setTeachers(r.data)).catch(() => {});
    listCourses().then(setCourses).catch(() => {});
  }, []);

  const addSlot = () => setSchedules((prev) => [...prev, { key: ++_slotKey, dayOfWeek: 'SAT', startTime: '08:00', endTime: '09:30' }]);
  const removeSlot = (key: number) => setSchedules((prev) => prev.filter((s) => s.key !== key));
  const updateSlot = (key: number, field: keyof Omit<DraftSchedule, 'key'>, value: string) =>
    setSchedules((prev) => prev.map((s) => s.key === key ? { ...s, [field]: value } : s));

  const validate = (): string | null => {
    const errs: string[] = [];
    if (!teacherId) errs.push(ar.instructorRequired);
    if (!isLegacy && !courseId) errs.push(ar.courseRequired);
    if (!groupType) errs.push('نوع المجموعة مطلوب');
    if (maxStudents && (isNaN(Number(maxStudents)) || Number(maxStudents) < 1))
      errs.push(ar.maxStudentsPositive);

    for (const s of schedules) {
      if (s.startTime.slice(0, 5) >= s.endTime.slice(0, 5))
        errs.push(`${ar.days[s.dayOfWeek as keyof typeof ar.days] ?? s.dayOfWeek}: وقت البداية يجب أن يسبق وقت النهاية`);
    }
    for (let i = 0; i < schedules.length; i++) {
      for (let j = i + 1; j < schedules.length; j++) {
        const a = schedules[i]!, b = schedules[j]!;
        const aStart = a.startTime.slice(0, 5), aEnd = a.endTime.slice(0, 5);
        const bStart = b.startTime.slice(0, 5), bEnd = b.endTime.slice(0, 5);
        if (a.dayOfWeek === b.dayOfWeek && !(aEnd <= bStart || bEnd <= aStart)) {
          errs.push(`حصص متداخلة يوم ${ar.days[a.dayOfWeek as keyof typeof ar.days] ?? a.dayOfWeek}: ${aStart}–${aEnd} و ${bStart}–${bEnd}`);
        }
      }
    }
    return errs.length > 0 ? errs.join(' · ') : null;
  };

  const submit = async () => {
    const validErr = validate();
    if (validErr) { setErr(validErr); return; }

    setSaving(true);
    setErr(null);
    try {
      const payload = {
        courseId:    courseId    || null,
        name:        courseId    ? undefined : (name || undefined),
        teacherId,
        groupType:   groupType   || null,
        groupNumber: groupNumber || null,
        maxStudents: maxStudents ? Number(maxStudents) : null,
      };
      let savedId = group?.id;
      if (group) {
        await updateGroup(group.id, payload);
      } else {
        const created = await createGroup(payload);
        savedId = created.id;
      }
      if (savedId) {
        const result = await replaceGroupSchedules(savedId, schedules.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime.slice(0, 5),
          endTime:   s.endTime.slice(0, 5),
        })));
        if (result.conflicts.length > 0) {
          const detail = result.conflicts.map((c) => `${c.day} ${c.time} يتعارض مع "${c.groupName}"`).join('; ');
          toast(ar.groups.conflictToast(detail), 'error');
        }
      }
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : ar.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const isLegacy = !!group && !group.courseId;

  return (
    <Modal
      open
      onClose={onClose}
      title={group ? ar.groups.editTitle : ar.groups.newTitle}
      width={560}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>{ar.cancel}</Btn>
          <Btn variant="primary" onClick={submit} disabled={saving}>{saving ? ar.saving : ar.save}</Btn>
        </>
      }
    >
      <div className="form-field">
        <label className="form-label">{ar.groups.course} <span style={{ color: 'var(--sa-danger)' }}>*</span></label>
        {isLegacy ? (
          <div>
            <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder={ar.legacyGroupName} />
            <div style={{ fontSize: 11, color: 'var(--sa-fg-3, #94a3b8)', marginTop: 3 }}>{ar.groups.legacy}</div>
          </div>
        ) : (
          <select className="form-input" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            <option value="">{ar.groups.selectCourse}</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
        )}
      </div>
      <div className="form-field">
        <label className="form-label">{ar.groups.teacher} <span style={{ color: 'var(--sa-danger)' }}>*</span></label>
        <select className="form-input" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
          <option value="">{ar.select}</option>
          {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName} ({t.email})</option>)}
        </select>
      </div>
      <div className="form-grid form-grid-3">
        <div className="form-field" style={{ margin: 0 }}>
          <label className="form-label">{ar.groups.type} <span style={{ color: 'var(--sa-danger)' }}>*</span></label>
          <select className="form-input" value={groupType} onChange={(e) => setGroupType(e.target.value)}>
            <option value="">{ar.groups.selectType}</option>
            <option value="theoretical">{ar.groups.types.theoretical}</option>
            <option value="practical">{ar.groups.types.practical}</option>
          </select>
        </div>
        <div className="form-field" style={{ margin: 0 }}>
          <label className="form-label">{ar.groups.sectionNo}</label>
          <input className="form-input" placeholder="1, 2, 3…" value={groupNumber} onChange={(e) => setGroupNumber(e.target.value)} />
        </div>
        <div className="form-field" style={{ margin: 0 }}>
          <label className="form-label">{ar.groups.maxStudents}</label>
          <input className="form-input" type="number" min={1} placeholder="∞" value={maxStudents} onChange={(e) => setMaxStudents(e.target.value)} />
        </div>
      </div>

      {/* Schedule editor */}
      <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{ar.groups.schedule_title}</span>
          <button type="button" onClick={addSlot}
            style={{ fontSize: 12, color: 'var(--sa-primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
            {ar.groups.addSlot}
          </button>
        </div>
        {schedules.length === 0 && (
          <div style={{ fontSize: 12, color: 'var(--sa-fg-3, #94a3b8)', padding: '8px 0' }}>{ar.groups.noSlots}</div>
        )}
        {schedules.map((s) => (
          <div key={s.key} className="schedule-slot" style={{ display: 'grid', gridTemplateColumns: '100px 1fr 1fr auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <select className="form-input" style={{ padding: '6px 8px', fontSize: 13 }} value={s.dayOfWeek}
              onChange={(e) => updateSlot(s.key, 'dayOfWeek', e.target.value)}>
              {DAYS.map((d) => <option key={d} value={d}>{ar.days[d as keyof typeof ar.days]}</option>)}
            </select>
            <input className="form-input" type="time" style={{ padding: '6px 8px', fontSize: 13 }} value={s.startTime}
              onChange={(e) => updateSlot(s.key, 'startTime', e.target.value)} />
            <input className="form-input" type="time" style={{ padding: '6px 8px', fontSize: 13 }} value={s.endTime}
              onChange={(e) => updateSlot(s.key, 'endTime', e.target.value)} />
            <button type="button" onClick={() => removeSlot(s.key)}
              style={{ background: 'none', border: 'none', color: 'var(--sa-danger)', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>
              ×
            </button>
          </div>
        ))}
      </div>

      {err && <p className="form-error">{err}</p>}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Group detail modal — enrolled list + link-students panel
// ---------------------------------------------------------------------------

function GroupDetailModal({ group, onClose }: { group: AdminGroup; onClose: () => void }) {
  const [enrolled, setEnrolled] = useState<GroupStudent[]>([]);
  const [tab, setTab] = useState<'enrolled' | 'link' | 'import'>('enrolled');
  const toast = useToast();

  const loadEnrolled = () => {
    listGroupStudents(group.id).then(setEnrolled).catch(() => setEnrolled([]));
  };
  useEffect(loadEnrolled, [group.id]);

  const remove = async (sid: string) => {
    if (!confirm(ar.groups.removeConfirm)) return;
    try {
      await removeGroupStudent(group.id, sid);
      toast(ar.studentRemoved, 'success');
      loadEnrolled();
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.removeFailed, 'error');
    }
  };

  const capacityInfo = group.maxStudents != null
    ? ` · ${enrolled.length} / ${group.maxStudents} السعة`
    : ` · ${ar.groups.enrolled(enrolled.length)}`;

  const TABS = [
    { key: 'enrolled' as const, label: ar.groups.tabs.enrolled(enrolled.length) },
    { key: 'link'     as const, label: ar.linkStudents },
    { key: 'import'   as const, label: ar.importFromFile },
  ];

  return (
    <Modal open onClose={onClose} title={group.name} width={640}
      footer={<Btn variant="secondary" onClick={onClose}>{ar.close}</Btn>}>
      <p style={{ margin: '0 0 12px', color: 'var(--sa-fg-2)', fontSize: 13 }}>
        {ar.groups.teacher}: <b>{group.teacher?.fullName}</b>{capacityInfo}
      </p>
      <div style={{ display: 'flex', gap: 4, marginBottom: 14, borderBottom: '1px solid var(--sa-border)' }}>
        {TABS.map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)} style={{
            padding: '6px 16px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 13,
            fontWeight: tab === key ? 700 : 400,
            color: tab === key ? 'var(--sa-primary)' : 'var(--sa-fg-2)',
            borderBottom: tab === key ? '2px solid var(--sa-primary)' : '2px solid transparent',
            marginBottom: -1, whiteSpace: 'nowrap',
          }}>{label}</button>
        ))}
      </div>
      {tab === 'enrolled' && <EnrolledList enrolled={enrolled} onRemove={remove} />}
      {tab === 'link' && (
        <LinkStudentsPanel
          groupId={group.id}
          maxStudents={group.maxStudents}
          currentCount={enrolled.length}
          enrolledIds={new Set(enrolled.map((s) => s.id))}
          onLinked={() => { loadEnrolled(); setTab('enrolled'); }}
        />
      )}
      {tab === 'import' && (
        <ImportRosterPanel groupId={group.id} onEnrolled={() => { loadEnrolled(); setTab('enrolled'); }} />
      )}
    </Modal>
  );
}

function EnrolledList({ enrolled, onRemove }: { enrolled: GroupStudent[]; onRemove: (id: string) => void }) {
  if (enrolled.length === 0) {
    return <p style={{ color: 'var(--sa-fg-2)', fontSize: 13 }}>{ar.noStudentsEnrolled}</p>;
  }
  return (
    <div style={{ maxHeight: 340, overflowY: 'auto' }}>
      {enrolled.map((s) => (
        <div key={s.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 0', borderBottom: '1px solid var(--sa-border)' }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{s.fullName}</div>
            <div style={{ fontSize: 11, color: 'var(--sa-fg-2)', fontFamily: 'var(--sa-font-mono)' }}>
              {s.universityNumber}{s.department && ` · ${s.department}`}{s.level && ` · سنة ${s.level}`}
            </div>
          </div>
          <button className="td-link" style={{ color: 'var(--sa-danger)', flexShrink: 0 }} onClick={() => onRemove(s.id)}>{ar.remove}</button>
        </div>
      ))}
    </div>
  );
}

function LinkStudentsPanel({
  groupId, maxStudents, currentCount, enrolledIds, onLinked,
}: {
  groupId: string;
  maxStudents: number | null;
  currentCount: number;
  enrolledIds: Set<string>;
  onLinked: () => void;
}) {
  const [meta, setMeta]           = useState<StudentMeta>({ departments: [], colleges: [], levels: [] });
  const [college, setCollege]     = useState('');
  const [department, setDept]     = useState('');
  const [level, setLevel]         = useState('');
  const [search, setSearch]       = useState('');
  const [results, setResults]     = useState<AdminStudent[]>([]);
  const [total, setTotal]         = useState(0);
  const [selected, setSelected]   = useState<Set<string>>(new Set());
  const [loading, setLoading]     = useState(false);
  const [linking, setLinking]     = useState(false);
  const toast = useToast();

  const remaining = maxStudents != null ? maxStudents - currentCount : null;

  useEffect(() => { getStudentMeta().then(setMeta).catch(() => {}); }, []);

  useEffect(() => {
    if (!college && !department && !level && !search.trim()) {
      setResults([]); setTotal(0); setSelected(new Set()); return;
    }
    setLoading(true);
    setSelected(new Set());
    listStudents({ college: college || undefined, department: department || undefined, level: level || undefined, search: search.trim() || undefined, limit: 200 })
      .then((r) => { setResults(r.data); setTotal(r.total); })
      .catch(() => { setResults([]); setTotal(0); })
      .finally(() => setLoading(false));
  }, [college, department, level, search]);

  const unenrolled = results.filter((s) => !enrolledIds.has(s.id));
  const alreadyCount = results.length - unenrolled.length;

  const toggle = (id: string) =>
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const selectAll = () => {
    const canAdd = remaining != null ? unenrolled.slice(0, remaining) : unenrolled;
    setSelected(new Set(canAdd.map((s) => s.id)));
  };
  const deselectAll = () => setSelected(new Set());

  const link = async () => {
    if (selected.size === 0) return;
    if (remaining != null && selected.size > remaining) {
      toast(`لا يمكن تسجيل ${selected.size} طالب — المتبقي ${remaining} مقعد فقط`, 'error');
      return;
    }
    setLinking(true);
    try {
      const result = await addGroupStudents(groupId, Array.from(selected));
      toast(ar.groups.enrollDone(result.added), 'success');
      onLinked();
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.enrollFailed, 'error');
    } finally {
      setLinking(false);
    }
  };

  const filterActive = !!(college || department || level || search.trim());

  return (
    <div>
      {remaining != null && (
        <div style={{ fontSize: 12, marginBottom: 10, padding: '6px 10px', borderRadius: 6,
          background: remaining <= 0 ? 'var(--sa-danger-soft, #fee2e2)' : 'var(--sa-surface-2)',
          color: remaining <= 0 ? 'var(--sa-danger)' : 'var(--sa-fg-2)' }}>
          {remaining <= 0
            ? ar.groups.full
            : `${remaining} مقعد متبقٍّ (السعة: ${maxStudents})`}
        </div>
      )}
      <div className="form-grid form-grid-3" style={{ marginBottom: 8 }}>
        <select className="form-input" value={college} onChange={(e) => { setCollege(e.target.value); setDept(''); }}>
          <option value="">{ar.students.allColleges}</option>
          {meta.colleges.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="form-input" value={department} onChange={(e) => setDept(e.target.value)}>
          <option value="">{ar.students.allDepts}</option>
          {meta.departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="form-input" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">{ar.students.allYears}</option>
          {meta.levels.map((l) => <option key={l} value={l}>{ar.students.year(l)}</option>)}
        </select>
      </div>
      <div style={{ marginBottom: 12 }}>
        <input className="form-input" placeholder="ابحث بالاسم أو الرقم الجامعي أو البريد…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {!filterActive && (
        <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--sa-fg-3)', fontSize: 13 }}>
          {ar.groups.filterPrompt}
        </div>
      )}
      {filterActive && (
        <>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}><Spinner /></div>
          ) : results.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--sa-fg-2)', fontSize: 13 }}>لا يوجد طلاب يطابقون هذا الفلتر.</div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--sa-fg-2)' }}>
                  {total > results.length ? `${results.length} من ${total} معروض · ` : `${results.length} طالب · `}
                  <span style={{ color: 'var(--sa-success)' }}>{ar.groups.notEnrolled(unenrolled.length)}</span>
                  {alreadyCount > 0 && <span style={{ color: 'var(--sa-fg-3)' }}> · {ar.groups.alreadyIn(alreadyCount)}</span>}
                  {' · '}<b>{ar.groups.selected(selected.size)}</b>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="td-link" style={{ fontSize: 12 }} onClick={selectAll} disabled={unenrolled.length === 0 || remaining === 0}>
                    تحديد الكل {remaining != null ? Math.min(unenrolled.length, remaining) : unenrolled.length}
                  </button>
                  {selected.size > 0 && <button className="td-link" style={{ fontSize: 12, color: 'var(--sa-fg-3)' }} onClick={deselectAll}>{ar.groups.deselect}</button>}
                </div>
              </div>
              <div style={{ maxHeight: 260, overflowY: 'auto', border: '1px solid var(--sa-border)', borderRadius: 8 }}>
                {results.map((s, i) => {
                  const isEnrolled = enrolledIds.has(s.id);
                  const checked = selected.has(s.id);
                  return (
                    <label key={s.id} style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '7px 12px',
                      borderBottom: i < results.length - 1 ? '1px solid var(--sa-border)' : 'none',
                      cursor: isEnrolled ? 'default' : 'pointer',
                      background: isEnrolled ? 'var(--sa-glass-strong)' : checked ? 'var(--sa-primary-soft)' : 'transparent',
                      opacity: isEnrolled ? 0.6 : 1,
                    }}>
                      <input type="checkbox" checked={checked} disabled={isEnrolled} onChange={() => toggle(s.id)} style={{ flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.fullName}</div>
                        <div style={{ fontSize: 11, color: 'var(--sa-fg-2)', fontFamily: 'var(--sa-font-mono)' }}>
                          {[s.universityNumber, s.department, s.college, s.level && `سنة ${s.level}`].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      {isEnrolled && <span style={{ fontSize: 11, color: 'var(--sa-success)', flexShrink: 0, fontWeight: 600 }}>✓ مسجّل</span>}
                    </label>
                  );
                })}
              </div>
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', gap: 8, alignItems: 'center' }}>
                {unenrolled.length > 0 && selected.size === 0 && (
                  <Btn variant="secondary" onClick={selectAll}>تحديد كل غير المسجلين ({remaining != null ? Math.min(unenrolled.length, remaining) : unenrolled.length})</Btn>
                )}
                <Btn variant="primary" onClick={link} disabled={selected.size === 0 || linking || remaining === 0}>
                  {linking ? ar.enrolling : ar.groups.enroll(selected.size)}
                </Btn>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Import Roster Panel — upload Excel with universityNumber column, preview, enroll
// ---------------------------------------------------------------------------

const STATUS_COLOR: Record<EnrollPreviewRow['status'], string> = {
  found:           'var(--sa-success)',
  alreadyEnrolled: 'var(--sa-fg-3)',
  notFound:        'var(--sa-danger)',
};
const STATUS_LABEL: Record<EnrollPreviewRow['status'], string> = {
  found:           ar.willEnroll,
  alreadyEnrolled: ar.alreadyInGroup,
  notFound:        ar.notFoundInSystem,
};

function ImportRosterPanel({ groupId, onEnrolled }: { groupId: string; onEnrolled: () => void }) {
  const [preview, setPreview]     = useState<EnrollPreviewResponse | null>(null);
  const [parsing, setParsing]     = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [fileName, setFileName]   = useState('');
  const [dragOver, setDragOver]   = useState(false);
  const toast = useToast();

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.xlsx')) { toast(ar.xlsxFileOnly, 'error'); return; }
    setFileName(file.name); setPreview(null); setParsing(true);
    try {
      const b64 = await fileToBase64(file);
      const result = await enrollPreview(groupId, b64);
      setPreview(result);
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.parseFailed, 'error');
    } finally {
      setParsing(false);
    }
  };

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (f) processFile(f); e.target.value = '';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files?.[0]; if (f) processFile(f);
  };

  const doEnroll = async () => {
    if (!preview || preview.foundIds.length === 0) return;
    setEnrolling(true);
    try {
      const r = await addGroupStudents(groupId, preview.foundIds);
      toast(ar.groups.enrollDone(r.added), 'success');
      onEnrolled();
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.enrollFailed, 'error');
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div>
      <div style={{ fontSize: 12, color: 'var(--sa-fg-2)', marginBottom: 12, lineHeight: 1.6 }}>
        ارفع ملف <code>.xlsx</code> يحتوي على عمود <code>universityNumber</code>. يجب أن يكون الطلاب موجودين مسبقاً في النظام.
      </div>
      <label style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
        padding: '28px 16px',
        border: `2px dashed ${dragOver ? 'var(--sa-primary)' : 'var(--sa-border-strong)'}`,
        borderRadius: 10,
        background: dragOver ? 'var(--sa-primary-soft)' : 'var(--sa-glass)',
        cursor: 'pointer', transition: 'border-color 150ms, background 150ms', marginBottom: 14,
      }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)} onDrop={onDrop}>
        <input type="file" accept=".xlsx" style={{ display: 'none' }} onChange={onFileInput} />
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
          style={{ color: dragOver ? 'var(--sa-primary)' : 'var(--sa-fg-3)' }}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" y1="3" x2="12" y2="15"/>
        </svg>
        <div style={{ fontSize: 13, fontWeight: 600, color: dragOver ? 'var(--sa-primary)' : 'var(--sa-fg-1)' }}>
          {parsing ? ar.parsingDots : fileName ? `استبدال: ${fileName}` : ar.dropXlsxHere}
        </div>
        <div style={{ fontSize: 11, color: 'var(--sa-fg-3)' }}>مصنف Excel (.xlsx)</div>
      </label>

      {preview && (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <SummaryPill count={preview.summary.found}           label="سيتم التسجيل"      color="var(--sa-success)" />
            <SummaryPill count={preview.summary.alreadyEnrolled} label="مسجّل مسبقاً" color="var(--sa-fg-3)" />
            <SummaryPill count={preview.summary.notFound}        label="غير موجود في النظام"    color="var(--sa-danger)" />
          </div>
          <div style={{ maxHeight: 260, overflowY: 'auto', border: '1px solid var(--sa-border)', borderRadius: 8, marginBottom: 12 }}>
            <table className="data-table" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>الصف</th><th>الرقم الجامعي</th><th>الاسم</th><th>القسم / السنة</th><th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.row}>
                    <td className="td-mono" style={{ color: 'var(--sa-fg-3)' }}>{r.row}</td>
                    <td className="td-mono">{r.universityNumber}</td>
                    <td>{r.fullName ?? <span className="td-muted">—</span>}</td>
                    <td className="td-muted" style={{ fontSize: 11 }}>
                      {[r.department, r.college, r.level && `سنة ${r.level}`].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td>
                      <span style={{ fontSize: 11, fontWeight: 600, color: STATUS_COLOR[r.status] }}>
                        {STATUS_LABEL[r.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Btn variant="secondary" onClick={() => { setPreview(null); setFileName(''); }}>{ar.clear}</Btn>
            <Btn variant="primary" onClick={doEnroll} disabled={preview.foundIds.length === 0 || enrolling}>
              {enrolling ? ar.enrolling : preview.foundIds.length === 0 ? ar.noStudentsToEnroll : ar.groups.enroll(preview.foundIds.length)}
            </Btn>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryPill({ count, label, color }: { count: number; label: string; color: string }) {
  if (count === 0) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999,
      background: `${color}18`, fontSize: 12, fontWeight: 600, color }}>
      <span style={{ fontSize: 15 }}>{count}</span>
      <span style={{ fontWeight: 400 }}>{label}</span>
    </div>
  );
}
