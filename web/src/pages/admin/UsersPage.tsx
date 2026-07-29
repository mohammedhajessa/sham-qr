import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import FormControl from '@mui/material/FormControl';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import AdminTablePanel from '../../components/AdminTablePanel.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import EditFormModal from '../../components/EditFormModal.js';
import { Avatar, Btn, Pill } from '../../components/ui.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  type AdminUser,
} from '../../lib/api/admin.js';
import type { Role } from '../../lib/api/types.js';
import ar from '../../lib/ar.js';
import { formatDate } from '../../lib/formatDate.js';
import { appConfirm } from '../../lib/appDialog.js';

export default function UsersPage() {
  const [data, setData] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [roleFilter, setRoleFilter] = useState<'' | 'ADMIN' | 'TEACHER'>('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const toast = useToast();

  const load = useCallback(() => {
    setLoading(true);
    listUsers({
      page,
      limit: 25,
      search: debouncedSearch || undefined,
      role: (roleFilter || undefined) as Role | undefined,
    })
      .then((r) => {
        setData(r.data);
        setTotal(r.total);
        setPages(r.pages);
      })
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  }, [page, debouncedSearch, roleFilter, toast]);

  useEffect(() => { load(); }, [load]);

  const columns: Column<AdminUser>[] = [
    {
      key: 'name',
      header: ar.users.fullName,
      render: (u) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Avatar name={u.fullName} size={28} />
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{u.fullName}</Typography>
            <Typography variant="caption" color="text.secondary">{u.email}</Typography>
          </Box>
        </Stack>
      ),
    },
    {
      key: 'role',
      header: ar.users.role,
      render: (u) => <Pill tone={u.role === 'ADMIN' ? 'live' : 'created'}>{ar.users.roles[u.role as keyof typeof ar.users.roles] ?? u.role}</Pill>,
    },
    {
      key: 'createdAt',
      header: ar.created,
      render: (u) => formatDate(u.createdAt),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (u) => (
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setEditing(u)}>{ar.edit}</Button>
          <Button
            size="small"
            color="error"
            onClick={async () => {
              if (!(await appConfirm(ar.users.deleteConfirm(u.fullName)))) return;
              try {
                await deleteUser(u.id);
                toast(ar.users.deleted, 'success');
                load();
              } catch (e) {
                toast(e instanceof Error ? e.message : ar.delete, 'error');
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
          <Typography variant="h1">{ar.users.title}</Typography>
        </Box>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.users.newUser}</Btn>
      </Box>
      <AdminTablePanel
        filterColumns={{ xs: '1fr', md: '1fr 1fr' }}
        filters={
          <>
            <TextField
              size="small"
              placeholder="ابحث بالاسم أو البريد الإلكتروني…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
            <FormControl size="small">
              <Select
                displayEmpty
                value={roleFilter}
                onChange={(e) => { setRoleFilter(e.target.value as '' | 'ADMIN' | 'TEACHER'); setPage(1); }}
              >
                <MenuItem value="">كل الأدوار</MenuItem>
                <MenuItem value="ADMIN">{ar.users.roles.ADMIN}</MenuItem>
                <MenuItem value="TEACHER">{ar.users.roles.TEACHER}</MenuItem>
              </Select>
            </FormControl>
          </>
        }
        belowFilters={
          (search || roleFilter) ? (
            <Button size="small" onClick={() => { setSearch(''); setRoleFilter(''); setPage(1); }}>مسح</Button>
          ) : undefined
        }
      >
        <DataTable
          columns={columns}
          rows={data}
          rowKey={(u) => u.id}
          loading={loading}
          page={page}
          pages={pages}
          total={total}
          onPageChange={setPage}
          emptyMessage="لا يوجد مستخدمون."
        />
      </AdminTablePanel>

      {creating && (
        <UserFormModal
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); toast(ar.users.created, 'success'); load(); }}
        />
      )}
      {editing && (
        <UserFormModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast(ar.users.updated, 'success'); load(); }}
        />
      )}
    </>
  );
}

function UserFormModal({
  user,
  onClose,
  onSaved,
}: {
  user?: AdminUser;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState(user?.email ?? '');
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [role, setRole] = useState<'ADMIN' | 'TEACHER'>((user?.role as 'ADMIN' | 'TEACHER') ?? 'TEACHER');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const submit = async () => {
    setSaving(true);
    setErr(null);
    try {
      if (user) {
        const patch: Record<string, unknown> = { email, fullName, role };
        if (password) patch.password = password;
        await updateUser(user.id, patch);
      } else {
        await createUser({ email, fullName, role, password });
      }
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : ar.saveFailed);
      toast(ar.saveFailed, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <EditFormModal
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      title={user ? ar.users.editTitle : ar.users.newTitle}
    >
      <TextField fullWidth size="small" label={ar.users.fullName} value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <TextField fullWidth size="small" label={ar.users.email} value={email} onChange={(e) => setEmail(e.target.value)} />
      <TextField
        fullWidth
        size="small"
        select
        label={ar.users.role}
        value={role}
        onChange={(e) => setRole(e.target.value as 'ADMIN' | 'TEACHER')}
      >
        <MenuItem value="TEACHER">{ar.users.roles.TEACHER}</MenuItem>
        <MenuItem value="ADMIN">{ar.users.roles.ADMIN}</MenuItem>
      </TextField>
      <TextField
        fullWidth
        size="small"
        type="password"
        label={user ? ar.users.newPassword + ' (اتركه فارغاً للإبقاء)' : ar.users.password}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {err && <Alert severity="error">{err}</Alert>}
    </EditFormModal>
  );
}
