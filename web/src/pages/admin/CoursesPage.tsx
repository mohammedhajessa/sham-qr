import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import DataTable, { type Column } from '../../components/DataTable.js';
import EditFormModal from '../../components/EditFormModal.js';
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
import { appConfirm } from '../../lib/appDialog.js';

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
        <Chip label={c.code} size="small" variant="outlined" sx={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, fontSize: 12 }} />
      ),
    },
    {
      key: 'name',
      header: ar.courses.name,
      render: (c) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.name}</Typography>
          {c.description && (
            <Typography variant="caption" color="text.secondary">
              {c.description.length > 60 ? c.description.slice(0, 60) + '…' : c.description}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      key: 'college',
      header: `${ar.courses.college} / ${ar.courses.department}`,
      render: (c) => (
        <Box sx={{ fontSize: 12 }}>
          {c.college && <Typography variant="body2" sx={{ fontWeight: 500 }}>{c.college}</Typography>}
          {c.department && <Typography variant="caption" color="text.secondary">{c.department}</Typography>}
          {!c.college && !c.department && <Typography color="text.disabled">—</Typography>}
        </Box>
      ),
    },
    {
      key: 'meta',
      header: `${ar.courses.creditHours} / ${ar.courses.semester}`,
      width: '110px',
      render: (c) => (
        <Box sx={{ fontSize: 12 }}>
          {c.creditHours != null && <Typography variant="body2">{c.creditHours} س.</Typography>}
          {c.semester && <Typography variant="caption" color="text.secondary">{SEMESTER_LABEL[c.semester] ?? c.semester}</Typography>}
          {c.creditHours == null && !c.semester && <Typography color="text.disabled">—</Typography>}
        </Box>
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
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setEditing(c)}>{ar.edit}</Button>
          <Button
            size="small"
            color="error"
            disabled={c._count.groups > 0}
            title={c._count.groups > 0 ? ar.reassignOrRemoveFirst : undefined}
            onClick={async () => {
              if (c._count.groups > 0) return;
              if (!(await appConfirm(ar.courses.deleteConfirm(c.name, c.code)))) return;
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
          </Button>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h1">{ar.courses.title}</Typography>
        </Box>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.courses.newCourse}</Btn>
      </Box>
      <Box>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ mb: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            placeholder={ar.courses.searchPlaceholder}
            value={filterSearch}
            onChange={(e) => setFilterSearch(e.target.value)}
            sx={{ minWidth: 220 }}
          />
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>{ar.courses.college}</InputLabel>
            <Select label={ar.courses.college} value={filterCollege} onChange={(e) => setFilterCollege(e.target.value)}>
              <MenuItem value="">{ar.courses.allColleges}</MenuItem>
              {meta.colleges.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>{ar.courses.department}</InputLabel>
            <Select label={ar.courses.department} value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
              <MenuItem value="">{ar.courses.allDepts}</MenuItem>
              {meta.departments.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
            </Select>
          </FormControl>
        </Stack>
        <DataTable columns={columns} rows={data} rowKey={(c) => c.id} loading={loading} emptyMessage={ar.noCourses} />
      </Box>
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
    <EditFormModal
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      title={course ? ar.editCourse : ar.newCourse}
      width={540}
    >
      <Stack direction="row" spacing={1.5}>
        <TextField fullWidth size="small" label={`${ar.courses.name} *`} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: قواعد البيانات" />
        <TextField size="small" label={`${ar.courses.code} *`} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="مثال: CS301" sx={{ minWidth: 130 }} slotProps={{ input: { sx: { fontFamily: "'IBM Plex Mono', monospace", textTransform: 'uppercase' } } }} />
      </Stack>
      <Stack direction="row" spacing={1.5}>
        <TextField fullWidth size="small" label={ar.courses.college} value={college} onChange={(e) => setCollege(e.target.value)} placeholder="مثال: كلية الهندسة" />
        <TextField fullWidth size="small" label={ar.courses.department} value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="مثال: علوم الحاسب" />
      </Stack>
      <Stack direction="row" spacing={1.5}>
        <TextField size="small" type="number" label={ar.courses.creditHours} value={creditHours}
          onChange={(e) => setCreditHours(e.target.value)} placeholder={ar.courses.creditsHint}
          slotProps={{ htmlInput: { min: 1, max: 20 } }} sx={{ minWidth: 130 }} />
        <TextField fullWidth size="small" select label={ar.courses.semester} value={semester} onChange={(e) => setSemester(e.target.value)}>
          <MenuItem value="">{ar.courses.anyTerm}</MenuItem>
          <MenuItem value="1">{ar.courses.semesters['1']}</MenuItem>
          <MenuItem value="2">{ar.courses.semesters['2']}</MenuItem>
          <MenuItem value="summer">{ar.courses.semesters.summer}</MenuItem>
        </TextField>
      </Stack>
      <TextField
        fullWidth
        size="small"
        multiline
        rows={3}
        label={`${ar.courses.description} ${ar.optional}`}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="وصف مختصر للمادة…"
      />
      {err && <Alert severity="error">{err}</Alert>}
    </EditFormModal>
  );
}
