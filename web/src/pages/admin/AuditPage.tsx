import { useEffect, useState } from 'react';
import DataTable, { type Column } from '../../components/DataTable.js';
import { Btn } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import { listAudit, type AuditEntry } from '../../lib/api/stats.js';
import ar from '../../lib/ar.js';

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [limit, setLimit] = useState(50);
  const toast = useToast();

  const load = () => {
    setLoading(true);
    listAudit(limit, actionFilter || undefined)
      .then(setEntries)
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [limit]);

  const columns: Column<AuditEntry>[] = [
    { key: 'when', header: ar.when, width: '170px', render: (a) => new Date(a.createdAt).toLocaleString('ar-SY') },
    { key: 'action', header: ar.action, render: (a) => <span className="td-mono">{a.action}</span> },
    { key: 'actor', header: ar.actor, render: (a) => a.actorRole ? `${a.actorRole}:${(a.actorId ?? '').slice(0, 8)}` : <span className="td-muted">—</span> },
    { key: 'resource', header: ar.resource, render: (a) => a.resource ?? <span className="td-muted">—</span> },
    { key: 'req', header: ar.request, render: (a) => a.requestId ? <span className="td-mono">{a.requestId}</span> : <span className="td-muted">—</span> },
  ];

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">النظام</div><h1>{ar.audit.title}</h1></div>
      </div>
      <div className="shell-body">
        <div className="search-bar">
          <input
            className="form-input"
            placeholder="تصفية الإجراء (مثال: admin.users)…"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') load(); }}
          />
          <select className="form-input" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            <option value={20}>20 إدخال</option>
            <option value={50}>50 إدخال</option>
            <option value={100}>100 إدخال</option>
            <option value={200}>200 إدخال</option>
          </select>
          <Btn variant="secondary" onClick={load}>تطبيق</Btn>
        </div>
        <DataTable columns={columns} rows={entries} rowKey={(a) => a.id} loading={loading} emptyMessage={ar.auditEntries} />
      </div>
    </>
  );
}
