import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import DataTable, { type Column } from '../../components/DataTable.js';
import { Btn } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import { listAudit, type AuditEntry } from '../../lib/api/stats.js';
import ar from '../../lib/ar.js';
import { formatDateTime } from '../../lib/formatDate.js';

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
    { key: 'when', header: ar.when, width: '170px', render: (a) => formatDateTime(a.createdAt) },
    {
      key: 'action',
      header: ar.action,
      render: (a) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>{a.action}</Typography>
      ),
    },
    {
      key: 'actor',
      header: ar.actor,
      render: (a) => a.actorRole
        ? `${a.actorRole}:${(a.actorId ?? '').slice(0, 8)}`
        : <Typography color="text.disabled">—</Typography>,
    },
    {
      key: 'resource',
      header: ar.resource,
      render: (a) => a.resource ?? <Typography color="text.disabled">—</Typography>,
    },
    {
      key: 'req',
      header: ar.request,
      render: (a) => a.requestId
        ? <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>{a.requestId}</Typography>
        : <Typography color="text.disabled">—</Typography>,
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3 }}>
        <Typography variant="overline" color="text.secondary">النظام</Typography>
        <Typography variant="h1">{ar.audit.title}</Typography>
      </Box>
      <Box>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ mb: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            placeholder="تصفية الإجراء (مثال: admin.users)…"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') load(); }}
            sx={{ minWidth: 260 }}
          />
          <TextField
            size="small"
            select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            sx={{ minWidth: 120 }}
          >
            <MenuItem value={20}>20 إدخال</MenuItem>
            <MenuItem value={50}>50 إدخال</MenuItem>
            <MenuItem value={100}>100 إدخال</MenuItem>
            <MenuItem value={200}>200 إدخال</MenuItem>
          </TextField>
          <Btn variant="secondary" onClick={load}>تطبيق</Btn>
        </Stack>
        <DataTable columns={columns} rows={entries} rowKey={(a) => a.id} loading={loading} emptyMessage={ar.auditEntries} />
      </Box>
    </>
  );
}
