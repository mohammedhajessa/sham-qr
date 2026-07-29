import { useEffect, useState, useMemo } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import AdminTablePanel from '../../components/AdminTablePanel.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import { Btn } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  fetchDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  fetchColleges,
  type Department,
  type College,
} from '../../lib/api/admin.js';
import { appConfirm } from '../../lib/appDialog.js';
import ar from '../../lib/ar.js';

export default function DepartmentsPage() {
  const [data, setData] = useState<Department[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  
  // Filters
  const [search, setSearch] = useState('');
  const [filterCollege, setFilterCollege] = useState('');
  
  const toast = useToast();

  const load = () => {
    setLoading(true);
    Promise.all([fetchDepartments(), fetchColleges()])
      .then(([depts, cols]) => {
        setData(depts);
        setColleges(cols);
      })
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const del = async (d: Department) => {
    if (!(await appConfirm(ar.departments.deleteConfirm))) return;
    try {
      await deleteDepartment(d.id);
      toast(ar.delete, 'success');
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.delete, 'error');
    }
  };

  const filteredData = useMemo(() => {
    let result = data;
    if (filterCollege) {
      result = result.filter(d => d.collegeId === filterCollege);
    }
    if (search) {
      const lower = search.toLowerCase();
      result = result.filter((d) => 
        d.name.toLowerCase().includes(lower) || 
        (d.code && d.code.toLowerCase().includes(lower)) ||
        (d.description && d.description.toLowerCase().includes(lower)) ||
        (d.college?.name && d.college.name.toLowerCase().includes(lower))
      );
    }
    return result;
  }, [data, search, filterCollege]);

  const columns: Column<Department>[] = [
    { key: 'name', header: ar.departments.name, render: (d) => <Typography variant="body2" sx={{ fontWeight: 600 }}>{d.name}</Typography> },
    { key: 'college', header: ar.departments.college, render: (d) => d.college?.name || '—' },
    { key: 'code', header: ar.departments.code, render: (d) => d.code || '—' },
    { key: 'desc', header: ar.departments.description, render: (d) => d.description || '—' },
    {
      key: 'actions',
      header: '',
      width: '120px',
      align: 'right',
      render: (d) => (
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setEditing(d)}>{ar.edit}</Button>
          <Button size="small" color="error" onClick={() => del(d)}>{ar.delete}</Button>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h1">{ar.departments.title}</Typography>
        </Box>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.departments.newDepartment}</Btn>
      </Box>

      <AdminTablePanel
        filterColumns={{ xs: '1fr', md: '1fr 1fr' }}
        filters={
          <>
            <TextField
              size="small"
              placeholder={ar.departments.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <FormControl size="small">
              <Select displayEmpty value={filterCollege} onChange={(e) => setFilterCollege(e.target.value)}>
                <MenuItem value="">{ar.departments.allColleges}</MenuItem>
                {colleges.map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </>
        }
      >
        <DataTable<Department> columns={columns} rows={filteredData} rowKey={(d) => d.id} loading={loading} emptyMessage={ar.departments.noData} />
      </AdminTablePanel>

      {creating && (
        <DepartmentFormModal
          colleges={colleges}
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); toast(ar.departments.added, 'success'); load(); }}
        />
      )}
      {editing && (
        <DepartmentFormModal
          colleges={colleges}
          department={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast(ar.departments.updated, 'success'); load(); }}
        />
      )}
    </>
  );
}

function DepartmentFormModal({ department, colleges, onClose, onSaved }: { department?: Department; colleges: College[]; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(department?.name ?? '');
  const [code, setCode] = useState(department?.code ?? '');
  const [description, setDescription] = useState(department?.description ?? '');
  const [collegeId, setCollegeId] = useState(department?.collegeId ?? '');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const submit = async () => {
    setSaving(true);
    try {
      if (department) {
        await updateDepartment(department.id, {
          name: name || undefined,
          code: code || undefined,
          description: description || undefined,
        });
      } else {
        await createDepartment({ collegeId, name, code: code || undefined, description: description || undefined });
      }
      onSaved();
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.saveFailed, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{department ? ar.departments.editTitle : ar.departments.newTitle}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
        {!department && (
          <TextField
            select
            fullWidth
            size="small"
            label={ar.departments.college}
            value={collegeId}
            onChange={(e) => setCollegeId(e.target.value)}
            required
          >
            <MenuItem value="">—</MenuItem>
            {colleges.map((c) => (
              <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
            ))}
          </TextField>
        )}
        <TextField autoFocus fullWidth size="small" label={ar.departments.name} value={name} onChange={(e) => setName(e.target.value)} required />
        <TextField fullWidth size="small" label={ar.departments.code} value={code} onChange={(e) => setCode(e.target.value)} />
        <TextField fullWidth size="small" label={ar.departments.description} value={description} onChange={(e) => setDescription(e.target.value)} multiline rows={3} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">{ar.cancel}</Button>
        <Button variant="contained" onClick={submit} disabled={!name || (!department && !collegeId) || saving}>
          {saving ? ar.saving : ar.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
