import { useEffect, useState } from 'react';
import DataTable, { type Column } from '../../components/DataTable.js';
import Modal from '../../components/Modal.js';
import { Avatar, Btn, Pill } from '../../components/ui.js';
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

export default function UsersPage() {
  const [data, setData] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'' | 'ADMIN' | 'TEACHER'>('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const toast = useToast();

  const load = () => {
    setLoading(true);
    listUsers({
      page,
      limit: 25,
      search: search || undefined,
      role: (roleFilter || undefined) as Role | undefined,
    })
      .then((r) => {
        setData(r.data);
        setTotal(r.total);
        setPages(r.pages);
      })
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page, roleFilter]);

  const columns: Column<AdminUser>[] = [
    {
      key: 'name',
      header: ar.users.fullName,
      render: (u) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name={u.fullName} size={28} />
          <div>
            <div style={{ fontWeight: 600 }}>{u.fullName}</div>
            <div className="td-muted" style={{ fontSize: 12 }}>{u.email}</div>
          </div>
        </div>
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
      render: (u) => new Date(u.createdAt).toLocaleDateString(),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (u) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button className="td-link" onClick={() => setEditing(u)}>{ar.edit}</button>
          <button
            className="td-link"
            style={{ color: 'var(--sa-danger)' }}
            onClick={async () => {
              if (!confirm(ar.users.deleteConfirm(u.fullName))) return;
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
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">{ar.management}</div><h1>{ar.users.title}</h1></div>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.users.newUser}</Btn>
      </div>
      <div className="shell-body">
        <div className="search-bar">
          <input
            className="form-input"
            placeholder="ابحث بالاسم أو البريد الإلكتروني…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { setPage(1); load(); } }}
          />
          <select
            className="form-input"
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value as 'ADMIN' | 'TEACHER' | ''); setPage(1); }}
          >
            <option value="">كل الأدوار</option>
            <option value="ADMIN">{ar.users.roles.ADMIN}</option>
            <option value="TEACHER">{ar.users.roles.TEACHER}</option>
          </select>
          <Btn variant="secondary" onClick={() => { setPage(1); load(); }}>{ar.search}</Btn>
          {(search || roleFilter) && (
            <button className="filter-clear-btn" onClick={() => { setSearch(''); setRoleFilter(''); setPage(1); load(); }}>مسح</button>
          )}
        </div>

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
      </div>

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
    <Modal
      open
      onClose={onClose}
      title={user ? ar.users.editTitle : ar.users.newTitle}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>{ar.cancel}</Btn>
          <Btn variant="primary" onClick={submit} disabled={saving}>{saving ? ar.saving : ar.save}</Btn>
        </>
      }
    >
      <div className="form-field">
        <label className="form-label">{ar.users.fullName}</label>
        <input className="form-input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </div>
      <div className="form-field">
        <label className="form-label">{ar.users.email}</label>
        <input className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="form-field">
        <label className="form-label">{ar.users.role}</label>
        <select className="form-input" value={role} onChange={(e) => setRole(e.target.value as 'ADMIN' | 'TEACHER')}>
          <option value="TEACHER">{ar.users.roles.TEACHER}</option>
          <option value="ADMIN">{ar.users.roles.ADMIN}</option>
        </select>
      </div>
      <div className="form-field">
        <label className="form-label">{user ? ar.users.newPassword + ' (اتركه فارغاً للإبقاء)' : ar.users.password}</label>
        <input className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {err && <p className="form-error">{err}</p>}
    </Modal>
  );
}
