import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import { getSession } from '../../lib/api/sessions.js';
import type { SessionDetail } from '../../lib/api/types.js';
import { Avatar, Btn, Score, Spinner, statusPill, StatCard } from '../../components/ui.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import * as Icons from '../../components/Icons.js';
import ar from '../../lib/ar.js';
import { formatDateTime, formatTime } from '../../lib/formatDate.js';

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getSession(id)
      .then(setSession)
      .catch((e) => setErr(e instanceof Error ? e.message : 'Load failed'));
  }, [id]);

  if (err) return (
    <Box sx={{ py: 4 }}>
      <Typography color="error">{err}</Typography>
    </Box>
  );

  if (!session) return (
    <Box sx={{ textAlign: 'center', py: 4 }}><Spinner /></Box>
  );

  const counts = {
    present: session.records.filter((r) => r.status === 'PRESENT').length,
    flagged: session.records.filter((r) => r.status === 'FLAGGED').length,
    absent: session.records.filter((r) => r.status === 'ABSENT').length,
  };

  type RecordRow = SessionDetail['records'][number];

  const columns: Column<RecordRow>[] = [
    {
      key: 'student',
      header: 'الطالب',
      render: (r) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Avatar name={r.fullName} size={28} />
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{r.fullName}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
              {r.universityNumber}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      key: 'time',
      header: 'الوقت',
      render: (r) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
          {formatTime(r.submittedAt)}
        </Typography>
      ),
    },
    { key: 'status', header: 'الحالة', render: (r) => statusPill(r.status) },
    {
      key: 'qrsound',
      header: 'QR/Sound',
      render: (r) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
          {r.qrValid ? '✓QR' : '✗QR'} · {r.soundValid ? '✓S' : '✗S'}
        </Typography>
      ),
    },
    {
      key: 'distance',
      header: 'المسافة',
      render: (r) => (
        <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
          {typeof r.distanceMeters === 'number' ? `${Math.round(r.distanceMeters)} m` : '—'}
        </Typography>
      ),
    },
    { key: 'score', header: 'الدرجة', render: (r) => <Score value={r.verificationScore} /> },
    {
      key: 'reason',
      header: 'السبب',
      render: (r) => (
        <Typography variant="caption" color="text.secondary">{r.reason ?? ''}</Typography>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="overline" color="text.secondary">تفاصيل الجلسة</Typography>
          <Typography variant="h1">{session.group?.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {session.classroom?.name} · {formatDateTime(session.startAt)}
          </Typography>
        </Box>
        <Link to="/teacher/sessions">
          <Btn variant="secondary"><Icons.ArrowLeft sx={{ fontSize: 14 }} /> الرجوع</Btn>
        </Link>
      </Box>

      {/* KPI strip */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label={ar.present}
            value={counts.present}
            icon={<Icons.CheckCircle sx={{ fontSize: 18 }} />}
            iconBg="success.light"
            iconColor="success.dark"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label={ar.flagged}
            value={counts.flagged}
            icon={<Icons.AlertTriangle sx={{ fontSize: 18 }} />}
            iconBg="warning.light"
            iconColor="warning.dark"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label={ar.absent}
            value={counts.absent}
            icon={<Icons.X sx={{ fontSize: 18 }} />}
            iconBg="error.light"
            iconColor="error.dark"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label={ar.total}
            value={session.records.length}
            icon={<Icons.Users sx={{ fontSize: 18 }} />}
            iconBg="primary.light"
            iconColor="primary.dark"
          />
        </Grid>
      </Grid>

      {/* Records table */}
      {session.records.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h4" sx={{ mb: 0.5 }}>📋</Typography>
            <Typography variant="h6">لا توجد سجلات لهذه الجلسة.</Typography>
          </CardContent>
        </Card>
      ) : (
        <DataTable
          columns={columns}
          rows={session.records}
          rowKey={(r) => r.id}
          loading={false}
        />
      )}
    </Box>
  );
}
