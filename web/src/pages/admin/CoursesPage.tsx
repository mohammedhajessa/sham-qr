import { useEffect, useMemo, useState } from 'react';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import AdminTablePanel from '../../components/AdminTablePanel.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listCourses,
  getCoursesMeta,
  createCourse,
  updateCourse,
  deleteCourse,
  fetchColleges,
  fetchDepartments,
  type College,
  type Department,
} from '../../lib/api/admin.js';
import type { AdminCourse, CoursesMeta } from '../../lib/api/admin.js';
import ar from '../../lib/ar.js';

const SEMESTER_LABEL: Record<string, string> = { '1': ar.courses.semesters['1'], '2': ar.courses.semesters['2'], summer: ar.courses.semesters.summer };
const COURSE_LEVELS = ['1', '2', '3', '4', '5', '6'] as const;

export default function CoursesPage() {
  const [data, setData] = useState<AdminCourse[]>([]);
  const [meta, setMeta] = useState<CoursesMeta>({ colleges: [], departments: [] });
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminCourse | null>(null);
  const [filterCollege, setFilterCollege] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const debouncedSearch = useDebouncedValue(filterSearch);
  const toast = useToast();

  const filteredDepts = useMemo(() => {
    if (!filterCollege) return meta.departments;
    const coll = meta.colleges.find((c) => c.name === filterCollege);
    if (!coll) return meta.departments;
    return meta.departments.filter((d) => d.collegeId === coll.id);
  }, [filterCollege, meta]);

  const load = () => {
    setLoading(true);
    listCourses({
      college: filterCollege || undefined,
      department: filterDept || undefined,
      level: filterLevel || undefined,
      search: debouncedSearch || undefined,
    })
      .then(setData)
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getCoursesMeta().then(setMeta).catch(() => {});
  }, []);

  useEffect(load, [filterCollege, filterDept, filterLevel, debouncedSearch]);

  const columns: Column<AdminCourse>[] = [
    {
      key: 'code',
      header: ar.courses.code,
      width: '100px',
      render: (c) => (
        <Typography component="span" sx={{ fontFamily: 'var(--sa-font-mono)', fontSize: 12, bgcolor: 'action.hover', px: 1, py: 0.5, borderRadius: 1, fontWeight: 700 }}>
          {c.code}
        </Typography>
      ),
    },
    {
      key: 'name',
      header: ar.courses.name,
      render: (c) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.name}</Typography>
          {c.description && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{c.description.length > 60 ? c.description.slice(0, 60) + '…' : c.description}</Typography>}
        </Box>
      ),
    },
    {
      key: 'college',
      header: `${ar.courses.college} / ${ar.courses.department}`,
      render: (c) => (
        <Box sx={{ fontSize: 12 }}>
          {c.college && <Typography variant="body2" sx={{ fontWeight: 500, fontSize: 12 }}>{c.college}</Typography>}
          {c.department && <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12 }}>{c.department}</Typography>}
          {!c.college && !c.department && <Typography variant="body2" color="text.disabled">—</Typography>}
        </Box>
      ),
    },
    {
      key: 'meta',
      header: `${ar.courses.level} / ${ar.courses.creditHours}`,
      width: '100px',
      render: (c) => (
        <Box sx={{ fontSize: 12 }}>
          {c.level && <Typography variant="body2" sx={{ fontSize: 12 }}>{ar.students.year(c.level)}</Typography>}
          {c.creditHours != null && <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12 }}>{c.creditHours} س.</Typography>}
          {!c.level && c.creditHours == null && <Typography variant="body2" color="text.disabled">—</Typography>}
        </Box>
      ),
    },
    {
      key: 'semester',
      header: ar.courses.semester,
      width: '100px',
      render: (c) => c.semester
        ? <Typography variant="body2" sx={{ fontSize: 12 }}>{SEMESTER_LABEL[c.semester] ?? c.semester}</Typography>
        : <Typography variant="body2" color="text.disabled">—</Typography>,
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
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setEditing(c)}>{ar.edit}</Button>
          <Button
            size="small"
            color={c._count.groups > 0 ? "inherit" : "error"}
            disabled={c._count.groups > 0}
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
          </Button>
        </Box>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h1">{ar.courses.title}</Typography>
        </Box>
        <Button variant="contained" onClick={() => setCreating(true)}>{ar.courses.newCourse}</Button>
      </Box>
      <AdminTablePanel
        filterColumns={{ xs: '1fr', md: '1fr 1fr 1fr 1fr' }}
        filters={
          <>
            <TextField
              size="small"
              placeholder={ar.courses.searchPlaceholder}
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
            />
            <FormControl size="small">
              <Select displayEmpty value={filterCollege} onChange={(e) => { setFilterCollege(e.target.value); setFilterDept(''); }}>
                <MenuItem value="">{ar.courses.allColleges}</MenuItem>
                {meta.colleges.map((c) => <MenuItem key={c.id} value={c.name}>{c.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small">
              <Select displayEmpty value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
                <MenuItem value="">{ar.courses.allDepts}</MenuItem>
                {filteredDepts.map((d) => <MenuItem key={d.id} value={d.name}>{d.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small">
              <Select displayEmpty value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                <MenuItem value="">{ar.courses.allLevels}</MenuItem>
                {COURSE_LEVELS.map((l) => <MenuItem key={l} value={l}>{ar.students.year(l)}</MenuItem>)}
              </Select>
            </FormControl>
          </>
        }
      >
        <DataTable columns={columns} rows={data} rowKey={(c) => c.id} loading={loading} emptyMessage={ar.noCourses} />
      </AdminTablePanel>
      {creating && (
        <CourseFormModal
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); toast(ar.courseCreated, 'success'); load(); getCoursesMeta().then(setMeta).catch(() => {}); }}
        />
      )}
      {editing && (
        <CourseFormModal
          course={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast(ar.courseUpdated, 'success'); load(); getCoursesMeta().then(setMeta).catch(() => {}); }}
        />
      )}
    </>
  );
}

function CourseFormModal({
  course,
  onClose,
  onSaved,
}: {
  course?: AdminCourse;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name,        setName]        = useState(course?.name ?? '');
  const [code,        setCode]        = useState(course?.code ?? '');
  const [description, setDescription] = useState(course?.description ?? '');
  const [college,     setCollege]     = useState(course?.college ?? '');
  const [department,  setDepartment]  = useState(course?.department ?? '');
  const [level,       setLevel]       = useState(course?.level ?? '');
  const [creditHours, setCreditHours] = useState(course?.creditHours != null ? String(course.creditHours) : '');
  const [semester,    setSemester]    = useState(course?.semester ?? '');
  const [collegesList, setCollegesList] = useState<College[]>([]);
  const [departmentsList, setDepartmentsList] = useState<Department[]>([]);
  const [err,         setErr]         = useState<string | null>(null);
  const [saving,      setSaving]      = useState(false);

  useEffect(() => {
    fetchColleges().then(setCollegesList).catch(() => {});
  }, []);

  useEffect(() => {
    const selectedCollege = collegesList.find((c) => c.name === college);
    if (selectedCollege) {
      fetchDepartments(selectedCollege.id).then(setDepartmentsList).catch(() => {});
    } else {
      fetchDepartments().then(setDepartmentsList).catch(() => {});
    }
  }, [college, collegesList]);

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
        level:       level              || undefined,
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
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{course ? ar.editCourse : ar.newCourse}</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField sx={{ flex: 2 }} required label={ar.courses.name} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: قواعد البيانات" size="small" />
            <TextField sx={{ flex: 1 }} required label={ar.courses.code} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="مثال: CS301" size="small" slotProps={{ htmlInput: { style: { fontFamily: 'var(--sa-font-mono)', textTransform: 'uppercase' } } }} />
          </Box>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <TextField
              sx={{ flex: 1, minWidth: 140 }}
              size="small"
              select
              label={ar.courses.college}
              value={college}
              onChange={(e) => { setCollege(e.target.value); setDepartment(''); }}
            >
              <MenuItem value="">—</MenuItem>
              {collegesList.map((c) => <MenuItem key={c.id} value={c.name}>{c.name}</MenuItem>)}
            </TextField>
            <TextField
              sx={{ flex: 1, minWidth: 140 }}
              size="small"
              select
              label={ar.courses.department}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              disabled={!college}
            >
              <MenuItem value="">—</MenuItem>
              {departmentsList.map((d) => <MenuItem key={d.id} value={d.name}>{d.name}</MenuItem>)}
            </TextField>
            <TextField
              sx={{ minWidth: 120 }}
              size="small"
              select
              label={ar.courses.level}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <MenuItem value="">—</MenuItem>
              {COURSE_LEVELS.map((l) => <MenuItem key={l} value={l}>{ar.students.year(l)}</MenuItem>)}
            </TextField>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField sx={{ flex: 1 }} type="number" label={ar.courses.creditHours} value={creditHours} onChange={(e) => setCreditHours(e.target.value)} placeholder={ar.courses.creditsHint} slotProps={{ htmlInput: { min: 1, max: 20 } }} size="small" />
            <FormControl sx={{ flex: 1 }} size="small">
              <InputLabel>{ar.courses.semester}</InputLabel>
              <Select value={semester} label={ar.courses.semester} onChange={(e) => setSemester(e.target.value)}>
                <MenuItem value="">{ar.courses.anyTerm}</MenuItem>
                <MenuItem value="1">{ar.courses.semesters['1']}</MenuItem>
                <MenuItem value="2">{ar.courses.semesters['2']}</MenuItem>
                <MenuItem value="summer">{ar.courses.semesters.summer}</MenuItem>
              </Select>
            </FormControl>
          </Box>
          <TextField fullWidth multiline rows={3} label={`${ar.courses.description} ${ar.optional}`} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف مختصر للمادة…" size="small" />
        </Box>
        {err && <Typography color="error" variant="body2" sx={{ mt: 2 }}>{err}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">{ar.cancel}</Button>
        <Button onClick={submit} variant="contained" disabled={saving}>{saving ? ar.saving : ar.save}</Button>
      </DialogActions>
    </Dialog>
  );
}
