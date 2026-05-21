import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { listSessions } from '../../lib/api/sessions.js';
import { ApiError } from '../../lib/api/client.js';
import type { SessionListItem } from '../../lib/api/types.js';
import { Btn, statusPill, Spinner } from '../../components/ui.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import ar from '../../lib/ar.js';
import { formatDate, formatTime } from '../../lib/formatDate.js';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((e) => setError(e instanceof ApiError ? e.message : ar.loadFailed));
  }, []);

  const columns: Column<SessionListItem>[] = [
    { key: 'group', header: ar.groups.title, render: (s) => <Typography variant="body2" sx={{ fontWeight: 600 }}>{s.group.name}</Typography> },
    { key: 'room', header: ar.classrooms.title, render: (s) => <Typography variant="body2" color="text.secondary">{s.classroom.name}</Typography> },
    { key: 'state', header: ar.classrooms.status, render: (s) => statusPill(s.state) },
    {
      key: 'start', header: 'وقت البدء', render: (s) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
          {formatDate(s.startAt)} {formatTime(s.startAt)}
        </Typography>
      ),
    },
    {
      key: 'records', header: 'السجلات', render: (s) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>{s._count.records}</Typography>
      ),
    },
    { key: 'avg', header: 'متوسط الدرجة', render: () => <Typography variant="body2" color="text.secondary">—</Typography> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => (
        <Link to={`/teacher/sessions/${s.id}/live`} style={{ textDecoration: 'none' }}>
          <Btn variant="ghost" sx={{ fontSize: '0.8rem' }}>فتح ←</Btn>
        </Link>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.users.roles.TEACHER}</Typography>
          <Typography variant="h1">{ar.mySessionsTitle}</Typography>
        </Box>
        <Link to="/teacher/sessions" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Btn variant="primary">+ جلسة جديدة</Btn>
        </Link>
      </Box>

      {error && <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>}

      {!sessions && !error && (
        <Box sx={{ py: 4, textAlign: 'center' }}><Spinner /></Box>
      )}

      {sessions && sessions.length === 0 && (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h4" sx={{ mb: 0.5 }}>📋</Typography>
            <Typography variant="h6" sx={{ mb: 0.5 }}>{ar.noSessions}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{ar.createFirst}</Typography>
            <Link to="/teacher/sessions" style={{ textDecoration: 'none', color: 'inherit' }}>
              <Btn variant="primary">{ar.createSession}</Btn>
            </Link>
          </CardContent>
        </Card>
      )}

      {sessions && sessions.length > 0 && (
        <DataTable
          columns={columns}
          rows={sessions}
          rowKey={(s) => s.id}
          loading={false}
        />
      )}
    </Box>
  );
}
