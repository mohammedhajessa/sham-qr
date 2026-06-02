import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import AdminTablePanel from '../../components/AdminTablePanel.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import EditFormModal from '../../components/EditFormModal.js';
import { Btn, Pill } from '../../components/ui.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listStudents,
  createStudent,
  updateStudent,
  resetDeviceBinding,
  fetchColleges,
  fetchDepartments,
  type College,
  type Department,
  type AdminStudent,
} from '../../lib/api/admin.js';
import ar from '../../lib/ar.js';
import { appConfirm } from '../../lib/appDialog.js';

const LEVELS = ['1', '2', '3', '4', '5', '6'];

export default function StudentsPage() {
  const [data, setData] = useState<AdminStudent[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminStudent | null>(null);
  const toast = useToast();
  const navigate = useNavigate();

  const load = useCallback(() => {
    setLoading(true);
    listStudents({ page, limit: 25, search: debouncedSearch || undefined })
      .then((r) => { setData(r.data); setTotal(r.total); setPages(r.pages); })
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, toast]);

  useEffect(() => { load(); }, [load]);

  const resetDevice = async (s: AdminStudent) => {
    if (!(await appConfirm(ar.students.resetConfirm))) return;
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
      render: (s) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>
          {s.universityNumber}
        </Typography>
      ),
    },
    {
      key: 'name',
      header: ar.users.fullName,
      render: (s) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{s.fullName}</Typography>
          <Typography variant="caption" color="text.secondary">{s.email}</Typography>
        </Box>
      ),
    },
    {
      key: 'dept',
      header: `${ar.students.department} / ${ar.students.college}`,
      render: (s) => (
        <Box>
          <Typography variant="body2" sx={{ fontSize: 13 }}>{s.department ?? <Typography component="span" color="text.disabled">—</Typography>}</Typography>
          {s.college && <Typography variant="caption" color="text.secondary">{s.college}</Typography>}
        </Box>
      ),
    },
    {
      key: 'level',
      header: ar.students.level,
      width: '70px',
      render: (s) => s.level
        ? <Pill tone="neutral">{ar.students.year(s.level)}</Pill>
        : <Typography color="text.disabled">—</Typography>,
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
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => navigate(`/admin/students/${s.id}/schedule`)}>الجدول</Button>
          <Button size="small" onClick={() => setEditing(s)}>{ar.edit}</Button>
          {s.deviceBound && (
            <Button size="small" color="warning" onClick={() => resetDevice(s)}>
              {ar.students.resetDevice}
            </Button>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h1">{ar.students.title}</Typography>
        </Box>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.students.newStudent}</Btn>
      </Box>
      <AdminTablePanel
        filters={
          <TextField
            size="small"
            placeholder="ابحث برقم الطالب أو الاسم أو البريد…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        }
      >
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
      </AdminTablePanel>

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
  const [collegesList, setCollegesList] = useState<College[]>([]);
  const [departmentsList, setDepartmentsList] = useState<Department[]>([]);

  useEffect(() => {
    fetchColleges().then(setCollegesList).catch(console.error);
  }, []);

  useEffect(() => {
    const selectedCollege = collegesList.find(c => c.name === college);
    if (selectedCollege) {
      fetchDepartments(selectedCollege.id).then(setDepartmentsList).catch(console.error);
    } else {
      fetchDepartments().then(setDepartmentsList).catch(console.error);
    }
  }, [college, collegesList]);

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
    <EditFormModal
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      title={student ? ar.students.editTitle : ar.students.newTitle}
      width={520}
    >
      <TextField fullWidth size="small" label={ar.students.universityNo} value={universityNumber} onChange={(e) => setUniversityNumber(e.target.value)} placeholder="مثال: U202001" />
      <TextField fullWidth size="small" label={ar.users.fullName} value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <TextField fullWidth size="small" type="email" label={ar.users.email} value={email} onChange={(e) => setEmail(e.target.value)} />
      <Stack direction="row" spacing={1.5}>
        <TextField
          size="small"
          select
          label={ar.students.level}
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          sx={{ minWidth: 100 }}
        >
          <MenuItem value="">—</MenuItem>
          {LEVELS.map((l) => <MenuItem key={l} value={l}>{ar.students.year(l)}</MenuItem>)}
        </TextField>
        <TextField fullWidth size="small" select label={ar.students.college} value={college} onChange={(e) => { setCollege(e.target.value); setDepartment(''); }}>
          <MenuItem value="">—</MenuItem>
          {collegesList.map((c) => <MenuItem key={c.id} value={c.name}>{c.name}</MenuItem>)}
        </TextField>
      </Stack>
      <TextField fullWidth size="small" select label={ar.students.department} value={department} onChange={(e) => setDepartment(e.target.value)}>
        <MenuItem value="">—</MenuItem>
        {departmentsList.map((d) => <MenuItem key={d.id} value={d.name}>{d.name}</MenuItem>)}
      </TextField>
      <TextField
        fullWidth
        size="small"
        type="password"
        label={student ? ar.users.newPassword + ' (اتركه فارغاً للإبقاء)' : ar.users.password}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {err && <Alert severity="error">{err}</Alert>}
    </EditFormModal>
  );
}
