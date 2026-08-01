import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import { getSession, updateAttendanceStatus } from '../../lib/api/sessions.js';
import type { SessionDetail } from '../../lib/api/types.js';
import { Avatar, Btn, Score, Spinner, statusPill, StatCard } from '../../components/ui.js';
import DataTable, { type Column } from '../../components/DataTable.js';
import * as Icons from '../../components/Icons.js';
import ar from '../../lib/ar.js';
import { formatDateTime, formatTime } from '../../lib/formatDate.js';
import { useToast } from '../../hooks/useToast.js';

function VerifyChip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <Chip
      size="small"
      label={label}
      icon={ok ? <Icons.CheckCircle sx={{ fontSize: 14 }} /> : <Icons.X sx={{ fontSize: 14 }} />}
      sx={{
        height: 26,
        fontWeight: 600,
        fontSize: '0.72rem',
        borderRadius: '9999px',
        bgcolor: ok ? 'success.light' : 'error.light',
        color: ok ? 'success.dark' : 'error.dark',
        '& .MuiChip-icon': {
          color: 'inherit',
          ml: 0.75,
          mr: -0.25,
        },
      }}
    />
  );
}

function attendanceReasonAr(r: {
  reason: string | null;
  qrValid: boolean;
  soundValid: boolean;
  geofenceValid?: boolean | null;
  distanceMeters?: number | null;
}): string {
  const stored = r.reason?.trim() ?? '';
  if (stored.includes('تعديل') || stored.includes('يدويا')) return stored;

  if (stored.startsWith('SOUND_MISSING') || (!r.soundValid && r.qrValid)) {
    return 'فشل التحقق من الصوت';
  }
  if (!r.qrValid && !r.soundValid) return 'فشل التحقق من QR والصوت';
  if (!r.qrValid) return 'فشل التحقق من رمز QR';
  if (!r.soundValid) return 'فشل التحقق من الصوت';

  if (stored.startsWith('GEOFENCE_MISS')) {
    if (typeof r.distanceMeters === 'number') {
      return `خارج نطاق القاعة (${Math.round(r.distanceMeters)} م)`;
    }
    return 'خارج نطاق القاعة (لا توجد إحداثيات)';
  }
  if (stored === 'No submission before session end') {
    return 'لم يتم التسجيل قبل انتهاء الجلسة';
  }
  if (stored) return stored;
  if (r.qrValid && r.soundValid) return 'تم التحقق من QR والصوت بنجاح';
  return '';
}

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<Record<string, 'PRESENT' | 'FLAGGED' | 'ABSENT'>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const toast = useToast();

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

  const getTargetStatus = (r: RecordRow) =>
    draftStatus[r.id] ?? (r.status === 'PRESENT' || r.status === 'FLAGGED' || r.status === 'ABSENT' ? r.status : 'ABSENT');

  const saveStatus = async (row: RecordRow) => {
    if (!id) return;
    const next = getTargetStatus(row);
    if (next === row.status) return;
    setSavingId(row.id);
    try {
      const updated = await updateAttendanceStatus(id, row.id, next);
      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          records: prev.records.map((rec) => (rec.id === updated.id ? updated : rec)),
        };
      });
      setDraftStatus((prev) => {
        const { [row.id]: _drop, ...rest } = prev;
        return rest;
      });
      toast('تم تحديث حالة الحضور', 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'فشل تحديث الحالة', 'error');
    } finally {
      setSavingId(null);
    }
  };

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
      key: 'manualStatus',
      header: 'تعديل يدوي',
      render: (r) => {
        const selected = getTargetStatus(r);
        const changed = selected !== r.status;
        return (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <TextField
              select
              size="small"
              value={selected}
              onChange={(e) =>
                setDraftStatus((prev) => ({
                  ...prev,
                  [r.id]: e.target.value as 'PRESENT' | 'FLAGGED' | 'ABSENT',
                }))
              }
              sx={{ minWidth: 120 }}
            >
              <MenuItem value="PRESENT">حاضر</MenuItem>
              <MenuItem value="FLAGGED">مشروط</MenuItem>
              <MenuItem value="ABSENT">غائب</MenuItem>
            </TextField>
            <Btn
              variant="secondary"
              onClick={() => void saveStatus(r)}
              disabled={!changed || savingId === r.id}
            >
              {savingId === r.id ? 'جارٍ الحفظ…' : 'حفظ'}
            </Btn>
          </Stack>
        );
      },
    },
    {
      key: 'qrsound',
      header: 'QR / صوت',
      render: (r) => (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <VerifyChip ok={r.qrValid} label="QR" />
          <VerifyChip ok={r.soundValid} label="صوت" />
        </Stack>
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
        <Typography variant="caption" color="text.secondary">
          {attendanceReasonAr(r)}
        </Typography>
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
