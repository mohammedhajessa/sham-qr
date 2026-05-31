import { useEffect, useRef, useState, useMemo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import { CloseRounded, UploadFileRounded } from '@mui/icons-material';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import DataTable, { type Column } from '../../components/DataTable.js';
import Modal from '../../components/Modal.js';
import EditFormModal from '../../components/EditFormModal.js';
import { Btn, Pill, Spinner } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listGroups,
  createGroup,
  updateGroup,
  listGroupStudents,
  addGroupStudents,
  removeGroupStudent,
  switchGroupStudentsBulk,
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
import { formatDate } from '../../lib/formatDate.js';
import { appConfirm } from '../../lib/appDialog.js';

const PAGE_SIZE = 20;

export default function GroupsPage() {
  const [paged, setPaged]     = useState<PagedResponse<AdminGroup> | null>(null);
  const [page, setPage]       = useState(1);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing]   = useState<AdminGroup | null>(null);
  const [detail, setDetail]     = useState<AdminGroup | null>(null);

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

  useEffect(() => {
    listCourses().then(setCourses).catch(() => {});
    listUsers({ role: 'TEACHER', limit: 200 }).then((r) => setTeachers(r.data)).catch(() => {});
  }, []);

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
        <Box>
          {g.course && (
            <Chip label={g.course.code} size="small" variant="outlined"
              sx={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, fontWeight: 700, mb: 0.5 }} />
          )}
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{g.name}</Typography>
        </Box>
      ),
    },
    {
      key: 'schedule',
      header: ar.groups.schedule,
      render: (g) => g.schedules && g.schedules.length > 0
        ? <Typography variant="caption" color="text.secondary">
            {g.schedules.map((s) => `${s.dayOfWeek} ${s.startTime}`).join(', ')}
          </Typography>
        : <Typography color="text.disabled">—</Typography>,
    },
    { key: 'teacher', header: ar.groups.teacher, render: (g) => g.teacher?.fullName ?? '—' },
    {
      key: 'students',
      header: ar.groups.students,
      render: (g) => (
        <Typography variant="body2">
          {g._count.students}
          {g.maxStudents != null && <Typography component="span" variant="caption" color="text.secondary"> / {g.maxStudents}</Typography>}
        </Typography>
      ),
    },
    { key: 'created', header: ar.created, render: (g) => formatDate(g.createdAt) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (g) => (
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setDetail(g)}>{ar.view}</Button>
          <Button size="small" onClick={() => setEditing(g)}>{ar.edit}</Button>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h1">{ar.groups.title}</Typography>
        </Box>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.groups.newGroup}</Btn>
      </Box>
      <Box>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ mb: 1.5, flexWrap: 'wrap' }}>
          <TextField size="small" placeholder={ar.groups.searchPlaceholder} value={filterSearch} onChange={(e) => onSearchChange(e.target.value)} sx={{ minWidth: 200 }} />
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>{ar.groups.course}</InputLabel>
            <Select label={ar.groups.course} value={filterCourse} onChange={(e) => { setFilterCourse(e.target.value); setPage(1); }}>
              <MenuItem value="">{ar.groups.allCourses}</MenuItem>
              {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.code} — {c.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>{ar.groups.teacher}</InputLabel>
            <Select label={ar.groups.teacher} value={filterTeacher} onChange={(e) => { setFilterTeacher(e.target.value); setPage(1); }}>
              <MenuItem value="">{ar.groups.allTeachers}</MenuItem>
              {teachers.map((t) => <MenuItem key={t.id} value={t.id}>{t.fullName}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>{ar.groups.type}</InputLabel>
            <Select label={ar.groups.type} value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }}>
              <MenuItem value="">{ar.groups.allTypes}</MenuItem>
              <MenuItem value="theoretical">{ar.groups.types.theoretical}</MenuItem>
              <MenuItem value="practical">{ar.groups.types.practical}</MenuItem>
            </Select>
          </FormControl>
        </Stack>
        {(filterCourse || filterTeacher || filterType || filterSearch) && (
          <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            {filterCourse && <Chip label={courses.find((c) => c.id === filterCourse)?.code ?? filterCourse} size="small" onDelete={() => { setFilterCourse(''); setPage(1); }} />}
            {filterTeacher && <Chip label={teachers.find((t) => t.id === filterTeacher)?.fullName ?? filterTeacher} size="small" onDelete={() => { setFilterTeacher(''); setPage(1); }} />}
            {filterType && <Chip label={ar.groups.types[filterType as keyof typeof ar.groups.types] ?? filterType} size="small" onDelete={() => { setFilterType(''); setPage(1); }} />}
            <Button size="small" onClick={() => { setFilterCourse(''); setFilterTeacher(''); setFilterType(''); setFilterSearch(''); setPage(1); }}>مسح الكل</Button>
          </Stack>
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
      </Box>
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
    <EditFormModal
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      title={group ? ar.groups.editTitle : ar.groups.newTitle}
      width={560}
    >
      {isLegacy ? (
        <Box>
          <TextField fullWidth size="small" label={ar.legacyGroupName} value={name} onChange={(e) => setName(e.target.value)} />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>{ar.groups.legacy}</Typography>
        </Box>
      ) : (
        <TextField fullWidth size="small" select label={`${ar.groups.course} *`} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <MenuItem value="">{ar.groups.selectCourse}</MenuItem>
          {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.code} — {c.name}</MenuItem>)}
        </TextField>
      )}
      <TextField fullWidth size="small" select label={`${ar.groups.teacher} *`} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
        <MenuItem value="">{ar.select}</MenuItem>
        {teachers.map((t) => <MenuItem key={t.id} value={t.id}>{t.fullName} ({t.email})</MenuItem>)}
      </TextField>
      <Stack direction="row" spacing={1.5}>
        <TextField fullWidth size="small" select label={`${ar.groups.type} *`} value={groupType} onChange={(e) => setGroupType(e.target.value)}>
          <MenuItem value="">{ar.groups.selectType}</MenuItem>
          <MenuItem value="theoretical">{ar.groups.types.theoretical}</MenuItem>
          <MenuItem value="practical">{ar.groups.types.practical}</MenuItem>
        </TextField>
        <TextField size="small" label={ar.groups.sectionNo} placeholder="1, 2, 3…" value={groupNumber} onChange={(e) => setGroupNumber(e.target.value)} sx={{ minWidth: 100 }} />
        <TextField size="small" type="number" label={ar.groups.maxStudents} placeholder="∞" value={maxStudents} onChange={(e) => setMaxStudents(e.target.value)}
          slotProps={{ htmlInput: { min: 1 } }} sx={{ minWidth: 100 }} />
      </Stack>

      <Box sx={{ mt: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{ar.groups.schedule_title}</Typography>
          <Button size="small" onClick={addSlot}>{ar.groups.addSlot}</Button>
        </Stack>
        {schedules.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{ar.groups.noSlots}</Typography>
        )}
        {schedules.map((s) => (
          <Stack key={s.key} direction="row" spacing={1} sx={{ mb: 1, alignItems: 'center' }}>
            <TextField size="small" select value={s.dayOfWeek} onChange={(e) => updateSlot(s.key, 'dayOfWeek', e.target.value)} sx={{ minWidth: 100 }}>
              {DAYS.map((d) => <MenuItem key={d} value={d}>{ar.days[d as keyof typeof ar.days]}</MenuItem>)}
            </TextField>
            <TextField size="small" type="time" value={s.startTime} onChange={(e) => updateSlot(s.key, 'startTime', e.target.value)} sx={{ minWidth: 100 }} />
            <TextField size="small" type="time" value={s.endTime} onChange={(e) => updateSlot(s.key, 'endTime', e.target.value)} sx={{ minWidth: 100 }} />
            <IconButton size="small" color="error" onClick={() => removeSlot(s.key)}>
              <CloseRounded sx={{ fontSize: 18 }} />
            </IconButton>
          </Stack>
        ))}
      </Box>

      {err && <Alert severity="error">{err}</Alert>}
    </EditFormModal>
  );
}

function GroupDetailModal({ group, onClose }: { group: AdminGroup; onClose: () => void }) {
  const [enrolled, setEnrolled] = useState<GroupStudent[]>([]);
  const [tab, setTab] = useState(0);
  const toast = useToast();

  const loadEnrolled = () => {
    listGroupStudents(group.id).then(setEnrolled).catch(() => setEnrolled([]));
  };
  useEffect(loadEnrolled, [group.id]);

  const remove = async (sid: string) => {
    if (!(await appConfirm(ar.groups.removeConfirm))) return;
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

  return (
    <Modal open onClose={onClose} title={group.name} width={640}
      footer={<Btn variant="secondary" onClick={onClose}>{ar.close}</Btn>}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {ar.groups.teacher}: <strong>{group.teacher?.fullName}</strong>{capacityInfo}
      </Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tab label={ar.groups.tabs.enrolled(enrolled.length)} />
        <Tab label={ar.linkStudents} />
        <Tab label={ar.importFromFile} />
      </Tabs>
      {tab === 0 && <EnrolledList group={group} enrolled={enrolled} onRemove={remove} onReload={loadEnrolled} />}
      {tab === 1 && (
        <LinkStudentsPanel
          groupId={group.id}
          maxStudents={group.maxStudents}
          currentCount={enrolled.length}
          enrolledIds={new Set(enrolled.map((s) => s.id))}
          onLinked={() => { loadEnrolled(); setTab(0); }}
        />
      )}
      {tab === 2 && (
        <ImportRosterPanel groupId={group.id} onEnrolled={() => { loadEnrolled(); setTab(0); }} />
      )}
    </Modal>
  );
}

function EnrolledList({ group, enrolled, onRemove, onReload }: { group: AdminGroup; enrolled: GroupStudent[]; onRemove: (id: string) => void; onReload: () => void }) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [switchingStudents, setSwitchingStudents] = useState<GroupStudent[] | null>(null);

  const toggleAll = (checked: boolean) => {
    if (checked) setSelectedIds(new Set(enrolled.map(s => s.id)));
    else setSelectedIds(new Set());
  };

  const toggleOne = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) next.add(id);
    else next.delete(id);
    setSelectedIds(next);
  };

  if (enrolled.length === 0) {
    return <Typography color="text.secondary" variant="body2">{ar.noStudentsEnrolled}</Typography>;
  }
  
  return (
    <>
      <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <FormControlLabel
          control={<Checkbox size="small" checked={selectedIds.size === enrolled.length && enrolled.length > 0} indeterminate={selectedIds.size > 0 && selectedIds.size < enrolled.length} onChange={(e) => toggleAll(e.target.checked)} />}
          label={`تحديد الكل (${selectedIds.size})`}
        />
        {selectedIds.size > 0 && (
          <Button size="small" variant="contained" onClick={() => setSwitchingStudents(enrolled.filter(s => selectedIds.has(s.id)))}>
            نقل المحدد ({selectedIds.size})
          </Button>
        )}
      </Box>
      <Box sx={{ maxHeight: 340, overflowY: 'auto' }}>
        {enrolled.map((s) => (
          <Stack key={s.id} direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', py: 1, borderBottom: 1, borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Checkbox size="small" checked={selectedIds.has(s.id)} onChange={(e) => toggleOne(s.id, e.target.checked)} />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{s.fullName}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                  {s.universityNumber}{s.department && ` · ${s.department}`}{s.level && ` · سنة ${s.level}`}
                </Typography>
              </Box>
            </Box>
            <Box>
              <Button size="small" onClick={() => setSwitchingStudents([s])}>نقل</Button>
              <Button size="small" color="error" onClick={() => onRemove(s.id)}>{ar.remove}</Button>
            </Box>
          </Stack>
        ))}
      </Box>
      {switchingStudents && (
        <SwitchGroupDialog
          currentGroup={group}
          students={switchingStudents}
          onClose={() => setSwitchingStudents(null)}
          onSuccess={() => { setSwitchingStudents(null); setSelectedIds(new Set()); onReload(); }}
        />
      )}
    </>
  );
}

function SwitchGroupDialog({ currentGroup, students, onClose, onSuccess }: { currentGroup: AdminGroup; students: GroupStudent[]; onClose: () => void; onSuccess: () => void }) {
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [targetId, setTargetId] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const toast = useToast();

  useEffect(() => {
    // Only fetch groups of the same course and same type
    listGroups({ courseId: currentGroup.courseId ?? undefined, groupType: currentGroup.groupType ?? undefined, limit: 100 })
      .then((res) => setGroups(res.data.filter(g => g.id !== currentGroup.id)))
      .catch(() => {});
  }, [currentGroup.courseId, currentGroup.groupType, currentGroup.id]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter(g => 
      !q || 
      g.name?.toLowerCase().includes(q) || 
      g.teacher?.fullName?.toLowerCase().includes(q)
    );
  }, [groups, search]);

  const targetGroup = groups.find(g => g.id === targetId);
  // Optional chaining fallback to 0 for _count.students in case it's somehow missing, but listGroups includes it.
  const targetCurrentCount = targetGroup?._count?.students ?? 0;
  const isOverCapacity = targetGroup && targetGroup.maxStudents !== null && (targetCurrentCount + students.length > targetGroup.maxStudents);

  const submit = async () => {
    if (!targetId || isOverCapacity) return;
    setBusy(true);
    try {
      await switchGroupStudentsBulk(currentGroup.id, students.map(s => s.id), targetId);
      toast(`تم نقل ${students.length} طالب بنجاح`, 'success');
      onSuccess();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'فشل النقل', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>نقل {students.length > 1 ? 'الطلاب' : 'الطالب'}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" sx={{ mb: 2 }}>
          نقل <strong>{students.length}</strong> طالب من المجموعة <strong>{currentGroup.name}</strong> إلى:
        </Typography>
        
        <TextField 
          fullWidth 
          size="small" 
          placeholder="بحث في المجموعات..." 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          sx={{ mb: 2 }} 
        />

        <FormControl fullWidth size="small" error={!!isOverCapacity}>
          <InputLabel>المجموعة الوجهة</InputLabel>
          <Select value={targetId} label="المجموعة الوجهة" onChange={(e) => setTargetId(e.target.value)}>
            {filteredGroups.length === 0 && <MenuItem disabled value="">لا توجد مجموعات مطابقة</MenuItem>}
            {filteredGroups.map((g) => {
              const capStr = g.maxStudents ? ` (${g._count?.students ?? 0}/${g.maxStudents})` : ` (${g._count?.students ?? 0})`;
              return (
                <MenuItem key={g.id} value={g.id}>
                  {g.name} - {g.teacher?.fullName} {capStr}
                </MenuItem>
              );
            })}
          </Select>
          {isOverCapacity && (
            <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>
              السعة لا تكفي (المتاح: {targetGroup!.maxStudents! - targetCurrentCount} مقعد)
            </Typography>
          )}
        </FormControl>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">{ar.cancel}</Button>
        <Button onClick={submit} variant="contained" disabled={busy || !targetId || isOverCapacity}>{busy ? 'جارٍ...' : 'نقل'}</Button>
      </DialogActions>
    </Dialog>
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
    <Box>
      {remaining != null && (
        <Alert severity={remaining <= 0 ? 'error' : 'info'} sx={{ mb: 1.5 }}>
          {remaining <= 0
            ? ar.groups.full
            : `${remaining} مقعد متبقٍّ (السعة: ${maxStudents})`}
        </Alert>
      )}
      <Stack direction="row" spacing={1.5} useFlexGap sx={{ mb: 1, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>{ar.students.college}</InputLabel>
          <Select label={ar.students.college} value={college} onChange={(e) => { setCollege(e.target.value); setDept(''); }}>
            <MenuItem value="">{ar.students.allColleges}</MenuItem>
            {meta.colleges.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>{ar.students.department}</InputLabel>
          <Select label={ar.students.department} value={department} onChange={(e) => setDept(e.target.value)}>
            <MenuItem value="">{ar.students.allDepts}</MenuItem>
            {meta.departments.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 100 }}>
          <InputLabel>{ar.students.level}</InputLabel>
          <Select label={ar.students.level} value={level} onChange={(e) => setLevel(e.target.value)}>
            <MenuItem value="">{ar.students.allYears}</MenuItem>
            {meta.levels.map((l) => <MenuItem key={l} value={l}>{ar.students.year(l)}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>
      <TextField fullWidth size="small" placeholder="ابحث بالاسم أو الرقم الجامعي أو البريد…" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ mb: 1.5 }} />
      {!filterActive && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
          {ar.groups.filterPrompt}
        </Typography>
      )}
      {filterActive && (
        <>
          {loading ? (
            <Box sx={{ textAlign: 'center', py: 3 }}><Spinner /></Box>
          ) : results.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>لا يوجد طلاب يطابقون هذا الفلتر.</Typography>
          ) : (
            <>
              <Stack direction="row" useFlexGap sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary">
                  {total > results.length ? `${results.length} من ${total} معروض · ` : `${results.length} طالب · `}
                  <Typography component="span" variant="caption" color="success.main">{ar.groups.notEnrolled(unenrolled.length)}</Typography>
                  {alreadyCount > 0 && <Typography component="span" variant="caption" color="text.disabled"> · {ar.groups.alreadyIn(alreadyCount)}</Typography>}
                  {' · '}<strong>{ar.groups.selected(selected.size)}</strong>
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button size="small" onClick={selectAll} disabled={unenrolled.length === 0 || remaining === 0}>
                    تحديد الكل {remaining != null ? Math.min(unenrolled.length, remaining) : unenrolled.length}
                  </Button>
                  {selected.size > 0 && <Button size="small" color="inherit" onClick={deselectAll}>{ar.groups.deselect}</Button>}
                </Stack>
              </Stack>
              <Paper variant="outlined" sx={{ maxHeight: 260, overflowY: 'auto', borderRadius: 2 }}>
                {results.map((s, i) => {
                  const isEnrolled = enrolledIds.has(s.id);
                  const checked = selected.has(s.id);
                  return (
                    <Box
                      key={s.id}
                      component="label"
                      sx={{
                        display: 'flex', alignItems: 'center', gap: 1.25, px: 1.5, py: 0.875,
                        borderBottom: i < results.length - 1 ? 1 : 0,
                        borderColor: 'divider',
                        cursor: isEnrolled ? 'default' : 'pointer',
                        bgcolor: isEnrolled ? 'action.disabledBackground' : checked ? 'primary.50' : 'transparent',
                        opacity: isEnrolled ? 0.6 : 1,
                      }}
                    >
                      <Checkbox size="small" checked={checked} disabled={isEnrolled} onChange={() => toggle(s.id)} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{s.fullName}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                          {[s.universityNumber, s.department, s.college, s.level && `سنة ${s.level}`].filter(Boolean).join(' · ')}
                        </Typography>
                      </Box>
                      {isEnrolled && <Typography variant="caption" color="success.main" sx={{ fontWeight: 600, flexShrink: 0 }}>✓ مسجّل</Typography>}
                    </Box>
                  );
                })}
              </Paper>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', mt: 1.5, alignItems: 'center' }}>
                {unenrolled.length > 0 && selected.size === 0 && (
                  <Btn variant="secondary" onClick={selectAll}>تحديد كل غير المسجلين ({remaining != null ? Math.min(unenrolled.length, remaining) : unenrolled.length})</Btn>
                )}
                <Btn variant="primary" onClick={link} disabled={selected.size === 0 || linking || remaining === 0}>
                  {linking ? ar.enrolling : ar.groups.enroll(selected.size)}
                </Btn>
              </Stack>
            </>
          )}
        </>
      )}
    </Box>
  );
}

const STATUS_COLOR: Record<EnrollPreviewRow['status'], string> = {
  found:           'success.main',
  alreadyEnrolled: 'text.disabled',
  notFound:        'error.main',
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
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, lineHeight: 1.6 }}>
        ارفع ملف <code>.xlsx</code> يحتوي على عمود <code>universityNumber</code>. يجب أن يكون الطلاب موجودين مسبقاً في النظام.
      </Typography>
      <Box
        component="label"
        sx={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1,
          py: 3.5, px: 2,
          border: 2, borderStyle: 'dashed',
          borderColor: dragOver ? 'primary.main' : 'divider',
          borderRadius: 2.5,
          bgcolor: dragOver ? 'primary.50' : 'action.hover',
          cursor: 'pointer', transition: 'all 150ms', mb: 2,
        }}
        onDragOver={(e: React.DragEvent) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)} onDrop={onDrop}
      >
        <input type="file" accept=".xlsx" style={{ display: 'none' }} onChange={onFileInput} />
        <UploadFileRounded sx={{ fontSize: 32, color: dragOver ? 'primary.main' : 'text.disabled' }} />
        <Typography variant="body2" color={dragOver ? 'primary.main' : 'text.primary'} sx={{ fontWeight: 600 }}>
          {parsing ? ar.parsingDots : fileName ? `استبدال: ${fileName}` : ar.dropXlsxHere}
        </Typography>
        <Typography variant="caption" color="text.disabled">مصنف Excel (.xlsx)</Typography>
      </Box>

      {preview && (
        <>
          <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 1.5, flexWrap: 'wrap' }}>
            {preview.summary.found > 0 && <Chip label={`${preview.summary.found} سيتم التسجيل`} size="small" color="success" variant="outlined" />}
            {preview.summary.alreadyEnrolled > 0 && <Chip label={`${preview.summary.alreadyEnrolled} مسجّل مسبقاً`} size="small" variant="outlined" />}
            {preview.summary.notFound > 0 && <Chip label={`${preview.summary.notFound} غير موجود في النظام`} size="small" color="error" variant="outlined" />}
          </Stack>
          <Paper variant="outlined" sx={{ maxHeight: 260, overflowY: 'auto', borderRadius: 2, mb: 1.5 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>الصف</TableCell>
                  <TableCell>الرقم الجامعي</TableCell>
                  <TableCell>الاسم</TableCell>
                  <TableCell>القسم / السنة</TableCell>
                  <TableCell>الحالة</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {preview.rows.map((r) => (
                  <TableRow key={r.row}>
                    <TableCell sx={{ fontFamily: "'IBM Plex Mono', monospace", color: 'text.secondary' }}>{r.row}</TableCell>
                    <TableCell sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>{r.universityNumber}</TableCell>
                    <TableCell>{r.fullName ?? <Typography color="text.disabled">—</Typography>}</TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {[r.department, r.college, r.level && `سنة ${r.level}`].filter(Boolean).join(' · ') || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontWeight: 600, color: STATUS_COLOR[r.status] }}>
                        {STATUS_LABEL[r.status]}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Btn variant="secondary" onClick={() => { setPreview(null); setFileName(''); }}>{ar.clear}</Btn>
            <Btn variant="primary" onClick={doEnroll} disabled={preview.foundIds.length === 0 || enrolling}>
              {enrolling ? ar.enrolling : preview.foundIds.length === 0 ? ar.noStudentsToEnroll : ar.groups.enroll(preview.foundIds.length)}
            </Btn>
          </Stack>
        </>
      )}
    </Box>
  );
}
