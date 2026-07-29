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
import AdminTablePanel from '../../components/AdminTablePanel.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import { Btn } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import { fetchColleges, createCollege, updateCollege, deleteCollege, type College } from '../../lib/api/admin.js';
import { appConfirm } from '../../lib/appDialog.js';
import ar from '../../lib/ar.js';

export default function CollegesPage() {
  const [data, setData] = useState<College[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<College | null>(null);
  const [search, setSearch] = useState('');
  const toast = useToast();

  const load = () => {
    setLoading(true);
    fetchColleges()
      .then(setData)
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const del = async (c: College) => {
    if (!(await appConfirm(ar.colleges.deleteConfirm))) return;
    try {
      await deleteCollege(c.id);
      toast(ar.delete, 'success');
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.delete, 'error');
    }
  };

  const filteredData = useMemo(() => {
    if (!search) return data;
    const lower = search.toLowerCase();
    return data.filter((c) => 
      c.name.toLowerCase().includes(lower) || 
      (c.code && c.code.toLowerCase().includes(lower)) ||
      (c.description && c.description.toLowerCase().includes(lower))
    );
  }, [data, search]);

  const columns: Column<College>[] = [
    { key: 'name', header: ar.colleges.name, render: (c) => <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.name}</Typography> },
    { key: 'code', header: ar.colleges.code, render: (c) => c.code || '—' },
    { key: 'desc', header: ar.colleges.description, render: (c) => c.description || '—' },
    {
      key: 'actions',
      header: '',
      width: '120px',
      align: 'right',
      render: (c) => (
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setEditing(c)}>{ar.edit}</Button>
          <Button size="small" color="error" onClick={() => del(c)}>{ar.delete}</Button>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h1">{ar.colleges.title}</Typography>
        </Box>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.colleges.newCollege}</Btn>
      </Box>

      <AdminTablePanel
        filters={
          <TextField
            size="small"
            placeholder={ar.colleges.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        }
      >
        <DataTable<College> columns={columns} rows={filteredData} rowKey={(c) => c.id} loading={loading} emptyMessage={ar.colleges.noData} />
      </AdminTablePanel>

      {creating && (
        <CollegeFormModal
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); toast(ar.colleges.added, 'success'); load(); }}
        />
      )}
      {editing && (
        <CollegeFormModal
          college={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast(ar.colleges.updated, 'success'); load(); }}
        />
      )}
    </>
  );
}

function CollegeFormModal({ college, onClose, onSaved }: { college?: College; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(college?.name ?? '');
  const [code, setCode] = useState(college?.code ?? '');
  const [description, setDescription] = useState(college?.description ?? '');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const submit = async () => {
    setSaving(true);
    try {
      if (college) {
        await updateCollege(college.id, {
          name: name || undefined,
          code: code || undefined,
          description: description || undefined,
        });
      } else {
        await createCollege({ name, code: code || undefined, description: description || undefined });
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
      <DialogTitle>{college ? ar.colleges.editTitle : ar.colleges.newTitle}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
        <TextField autoFocus fullWidth size="small" label={ar.colleges.name} value={name} onChange={(e) => setName(e.target.value)} required />
        <TextField fullWidth size="small" label={ar.colleges.code} value={code} onChange={(e) => setCode(e.target.value)} />
        <TextField fullWidth size="small" label={ar.colleges.description} value={description} onChange={(e) => setDescription(e.target.value)} multiline rows={3} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">{ar.cancel}</Button>
        <Button variant="contained" onClick={submit} disabled={!name || saving}>
          {saving ? ar.saving : ar.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
