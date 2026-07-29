import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import { listSessions } from '../../lib/api/sessions.js';
import { listMyGroups } from '../../lib/api/teacher.js';
import type { SessionListItem, TeacherGroup } from '../../lib/api/types.js';
import { Btn, statusPill } from '../../components/ui.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import NewSessionForm from '../../components/teacher/NewSessionForm.js';
import DateField from '../../components/m3/DateField.js';
import ar from '../../lib/ar.js';
import { formatDateTime } from '../../lib/formatDate.js';

export default function SessionHistoryPage() {
  const [searchParams] = useSearchParams();
  const prefillGroupId = searchParams.get('groupId') ?? undefined;
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null);
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [groupFilter, setGroupFilter] = useState(prefillGroupId ?? '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const reloadSessions = () => {
    listSessions()
      .then(setSessions)
      .catch((e) => setErr(e instanceof Error ? e.message : ar.loadFailed));
  };

  useEffect(() => {
    Promise.all([listSessions(), listMyGroups()])
      .then(([s, g]) => { setSessions(s); setGroups(g); })
      .catch((e) => setErr(e instanceof Error ? e.message : ar.loadFailed));
  }, []);

  useEffect(() => {
    if (prefillGroupId) setGroupFilter(prefillGroupId);
  }, [prefillGroupId]);

  const filtered = useMemo(() => {
    if (!sessions) return [];
    return sessions.filter((s) => {
      if (groupFilter && s.groupId !== groupFilter) return false;
      if (from && s.startAt < from) return false;
      if (to && s.startAt > new Date(new Date(to).getTime() + 86400000).toISOString()) return false;
      return true;
    });
  }, [sessions, groupFilter, from, to]);

  const columns: Column<SessionListItem>[] = [
    { key: 'group', header: ar.groups.title, render: (s) => <Typography variant="body2" sx={{ fontWeight: 600 }}>{s.group.name}</Typography> },
    { key: 'room', header: ar.classrooms.title, render: (s) => <Typography variant="body2" color="text.secondary">{s.classroom.name}</Typography> },
    { key: 'state', header: ar.classrooms.status, render: (s) => statusPill(s.state) },
    {
      key: 'start', header: 'وقت البدء', render: (s) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
          {formatDateTime(s.startAt)}
        </Typography>
      ),
    },
    { key: 'records', header: 'السجلات', render: (s) => s._count.records },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => s.state === 'ENDED'
        ? (
          <Link to={`/teacher/sessions/${s.id}`} style={{ textDecoration: 'none' }}>
            <Btn variant="ghost" sx={{ fontSize: '0.8rem' }}>التفاصيل ←</Btn>
          </Link>
        )
        : (
          <Link to={`/teacher/sessions/${s.id}/live`} style={{ textDecoration: 'none' }}>
            <Btn variant="ghost" sx={{ fontSize: '0.8rem' }}>فتح ←</Btn>
          </Link>
        ),
    },
  ];

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <Typography variant="overline" color="text.secondary">{ar.users.roles.TEACHER}</Typography>
        <Typography variant="h1">{ar.mySessionsTitle}</Typography>
      </Box>

      <NewSessionForm initialGroupId={prefillGroupId} onCreated={reloadSessions} />

      {err && <Typography color="error" sx={{ mb: 2 }}>{err}</Typography>}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2.5 }}>
        <TextField
          select
          size="small"
          label="المجموعة"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">{ar.filterGroupAll}</MenuItem>
          {groups.map((g) => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
        </TextField>
        <DateField label={ar.filterFrom} value={from} onChange={setFrom} maxDate={to || undefined} />
        <DateField label={ar.filterTo} value={to} onChange={setTo} minDate={from || undefined} />
      </Stack>

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(s) => s.id}
        loading={sessions === null}
        emptyMessage={ar.noSessionsMatch}
      />
    </Box>
  );
}
