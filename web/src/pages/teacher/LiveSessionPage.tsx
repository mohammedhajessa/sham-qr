import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Slider from '@mui/material/Slider';
import Collapse from '@mui/material/Collapse';
import Alert from '@mui/material/Alert';
import QRCanvas from '../../components/QRCanvas.js';
import { useBroadcaster } from '../../hooks/useBroadcaster.js';
import { useSoundSettings } from '../../hooks/useSoundSettings.js';
import { useQrStream } from '../../hooks/useQrStream.js';
import { useLiveAttendance } from '../../hooks/useLiveAttendance.js';
import { activateSession, endSession, getSession } from '../../lib/api/sessions.js';
import { ApiError } from '../../lib/api/client.js';
import { formatTime } from '../../lib/formatDate.js';
import { appAlert } from '../../lib/appDialog.js';
import type { SessionDetail } from '../../lib/api/types.js';
import { Btn, Pill, Avatar, Score, statusPill, Spinner } from '../../components/ui.js';
import * as Icons from '../../components/Icons.js';
import ar from '../../lib/ar.js';

export default function LiveSessionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emitterOn, setEmitterOn] = useState(false);
  const [ending, setEnding] = useState(false);
  const [attendTab, setAttendTab] = useState<'present' | 'all' | 'rejected'>('present');
  const [countdown, setCountdown] = useState(10);
  const [fullscreen, setFullscreen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const broadcaster = useBroadcaster();
  const sound = useSoundSettings();
  const [soundOpen, setSoundOpen] = useState(false);
  const active = session?.state === 'ACTIVE';
  const qr = useQrStream(id, active);
  const live = useLiveAttendance(id, active);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        let s = await getSession(id);
        if (s.state === 'CREATED') {
          await activateSession(id);
          s = await getSession(id);
        }
        if (!cancelled) setSession(s);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : ar.loadFailed);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    broadcaster.setVolume(sound.volume);
    broadcaster.setShiftHz(sound.shiftHz);
  }, [sound.volume, sound.shiftHz, broadcaster]);

  useEffect(() => {
    if (!qr.token) return;
    try { broadcaster.setToken(qr.token.soundToken); } catch { /* ignore */ }
  }, [qr.token, broadcaster]);

  useEffect(() => {
    if (!qr.token) return;
    const expiresAt = qr.token.expiresAt;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setCountdown(remaining);
    }, 250);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [qr.token]);

  const startEmit = async () => {
    try { await broadcaster.start(); setEmitterOn(true); }
    catch (err) { setError(err instanceof Error ? err.message : 'خطأ في الصوت'); }
  };

  const end = async () => {
    if (!id) return;
    setEnding(true);
    try {
      const result = await endSession(id);
      broadcaster.stop();
      await appAlert(`تم إنهاء الجلسة. تم تسجيل ${result.absentMarked} طالب كغائب.`);
      navigate('/teacher/sessions');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'فشل إنهاء الجلسة');
      setEnding(false);
    }
  };

  const stats = useMemo(() => {
    const present = live.records.filter((r) => r.status === 'PRESENT').length;
    const flagged = live.records.filter((r) => r.status === 'FLAGGED').length;
    const total   = live.records.length;
    const rejected = live.rejected.length;
    return { present, flagged, total, rejected };
  }, [live.records, live.rejected]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFullscreen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const visibleRecords = attendTab === 'present'
    ? live.records.filter((r) => r.status === 'PRESENT' || r.status === 'FLAGGED')
    : live.records;

  const cntWarn = countdown <= 3;

  if (error && !session) return (
    <Box sx={{ py: 4 }}>
      <Typography color="error">{error}</Typography>
    </Box>
  );

  if (!session) return (
    <Box sx={{ py: 4, textAlign: 'center' }}><Spinner /></Box>
  );

  if (session.state === 'ENDED') return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="overline" color="text.secondary">الجلسة</Typography>
        <Typography variant="h1">انتهت الجلسة</Typography>
      </Box>
      <Card sx={{ maxWidth: 480 }}>
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant="body1">
            {session.group?.name} · {session.classroom?.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            هذه الجلسة لم تعد نشطة.
          </Typography>
          <Btn variant="secondary" onClick={() => navigate('/teacher/sessions')}>
            <Icons.ArrowLeft sx={{ fontSize: 14 }} /> الرجوع إلى الجلسات
          </Btn>
        </CardContent>
      </Card>
    </Box>
  );

  return (
    <Box>
      {/* Page header */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1.5 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">جلسة نشطة</Typography>
          <Typography variant="h1">{session.group?.name}</Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          <Btn variant="secondary" onClick={() => setFullscreen(true)}>
            <Icons.Maximize sx={{ fontSize: 14 }} /> ملء الشاشة
          </Btn>
          {!emitterOn
            ? <Btn variant="accent" onClick={startEmit}>
                <Icons.Volume2 sx={{ fontSize: 14 }} /> تفعيل الصوت
              </Btn>
            : <Btn variant="secondary" onClick={() => { broadcaster.stop(); setEmitterOn(false); }}>
                <Icons.VolumeX sx={{ fontSize: 14 }} /> كتم
              </Btn>
          }
          <Btn variant="danger-solid" onClick={end} disabled={ending}>
            <Icons.Square sx={{ fontSize: 14 }} />
            {ending ? ar.endingDots : ar.endSession}
          </Btn>
        </Stack>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {/* ─── QR panel ─── */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{
            border: qr.connected ? 2 : 1,
            borderColor: qr.connected ? 'primary.main' : 'divider',
          }}>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {/* Connection header */}
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                {qr.connected
                  ? <Pill tone="live">مباشر</Pill>
                  : <Pill tone="neutral">جارٍ الاتصال…</Pill>
                }
                <Typography variant="caption" color="text.secondary">
                  {session.classroom?.name} · بدأ {formatTime(session.startAt)}
                </Typography>
              </Stack>

              {/* QR + info side-by-side */}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: 'center' }}>
                <Box sx={{
                  borderRadius: 2,
                  overflow: 'hidden',
                  bgcolor: 'background.default',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  {qr.token
                    ? <QRCanvas value={qr.token.qrPayload} size={240} />
                    : <Box sx={{ width: 240, height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography variant="body2" color="text.disabled">بانتظار البث…</Typography>
                      </Box>
                  }
                </Box>

                <Box sx={{ flex: 1, minWidth: 180 }}>
                  <Typography variant="overline" color="text.secondary">رمز الصوت</Typography>
                  <Typography variant="h4" sx={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontWeight: 700,
                    letterSpacing: 1,
                    mb: 2.5,
                  }}>
                    {qr.token?.soundToken ?? '—'}
                  </Typography>

                  {/* Countdown */}
                  <Box sx={{ mb: 0.5 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">يتجدد خلال</Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: "'IBM Plex Mono', monospace",
                          fontWeight: 700,
                          color: cntWarn ? 'error.main' : 'text.primary',
                        }}
                      >
                        00:{String(countdown).padStart(2, '0')}
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={(countdown / 10) * 100}
                      color={cntWarn ? 'error' : 'primary'}
                      sx={{
                        height: 6,
                        borderRadius: 3,
                        bgcolor: 'rgba(27, 63, 122, 0.15)',
                        '& .MuiLinearProgress-bar': {
                          bgcolor: cntWarn ? undefined : '#1B3F7A',
                        },
                      }}
                    />
                  </Box>

                  {/* Sound badge + settings */}
                  <Box sx={{ mt: 2.5 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Chip
                        icon={emitterOn
                          ? <Icons.Volume2 sx={{ fontSize: 16 }} />
                          : <Icons.VolumeX sx={{ fontSize: 16 }} />}
                        label={
                          <Box>
                            <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', lineHeight: 1.3 }}>
                              {emitterOn ? ar.broadcastingUltrasonic : ar.ultrasonicMuted}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
                              {emitterOn ? `غير مسموع · ${sound.carrierRange}` : ar.enableSound}
                            </Typography>
                          </Box>
                        }
                        variant={emitterOn ? 'filled' : 'outlined'}
                        color={emitterOn ? 'primary' : 'default'}
                        sx={{ height: 'auto', py: 0.75, flex: 1, justifyContent: 'flex-start', '& .MuiChip-label': { py: 0.5 } }}
                      />
                      <IconButton
                        size="small"
                        onClick={() => setSoundOpen((o) => !o)}
                        sx={{
                          bgcolor: soundOpen ? 'primary.light' : 'action.hover',
                          color: soundOpen ? 'primary.dark' : 'text.secondary',
                        }}
                      >
                        <Icons.Settings sx={{ fontSize: 18 }} />
                      </IconButton>
                    </Stack>

                    <Collapse in={soundOpen}>
                      <Card variant="outlined" sx={{ mt: 1.5, bgcolor: 'action.hover' }}>
                        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, '&:last-child': { pb: 2 } }}>
                          {/* Preset pills */}
                          <Box>
                            <Typography variant="overline" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                              نوع السماعة
                            </Typography>
                            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                              {sound.presets.map((p) => (
                                <Chip
                                  key={p.id}
                                  label={
                                    <>
                                      {p.id === 'laptop' ? 'حاسوب محمول' : p.id === 'external' ? 'سماعة خارجية' : p.id === 'hifi' ? 'عالية الدقة' : p.label}
                                      <Typography component="span" variant="caption" sx={{ opacity: 0.65, ml: 0.5 }}>
                                        {p.carrierRange}
                                      </Typography>
                                    </>
                                  }
                                  onClick={() => sound.applyPreset(p.id)}
                                  variant={sound.presetId === p.id ? 'filled' : 'outlined'}
                                  color={sound.presetId === p.id ? 'primary' : 'default'}
                                  size="small"
                                  sx={{ fontWeight: 600 }}
                                />
                              ))}
                            </Stack>
                          </Box>

                          {/* Volume slider */}
                          <Box>
                            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                              <Typography variant="overline" color="text.secondary">مستوى الصوت</Typography>
                              <Typography variant="caption" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                                {sound.volume} / 50
                              </Typography>
                            </Stack>
                            <Slider
                              min={1} max={50}
                              value={sound.volume}
                              onChange={(_e, v) => sound.setVolume(v as number)}
                              size="small"
                              color="primary"
                            />
                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                              <Typography variant="caption" color="text.disabled">أهدأ (سماعات قوية)</Typography>
                              <Typography variant="caption" color="text.disabled">أعلى (سماعات ضعيفة)</Typography>
                            </Stack>
                          </Box>

                          {/* Carrier shift slider */}
                          <Box>
                            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                              <Typography variant="overline" color="text.secondary">إزاحة الحامل</Typography>
                              <Typography variant="caption" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                                {sound.carrierRange}
                              </Typography>
                            </Stack>
                            <Slider
                              min={1000} max={4000} step={500}
                              value={sound.shiftHz}
                              onChange={(_e, v) => sound.setShiftHz(v as number)}
                              size="small"
                              color="primary"
                            />
                            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                              <Typography variant="caption" color="text.disabled">توافق أعلى (سماعات الحاسوب)</Typography>
                              <Typography variant="caption" color="text.disabled">خفاء أعلى (سماعات جيدة)</Typography>
                            </Stack>
                          </Box>

                          <Typography variant="caption" color="text.disabled" sx={{ lineHeight: 1.5 }}>
                            تُحفظ الإعدادات تلقائياً. إذا توقفت الهواتف عن الالتقاط، خفّض الإزاحة أو ارفع الصوت.
                          </Typography>
                        </CardContent>
                      </Card>
                    </Collapse>
                  </Box>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* ─── Attendance feed ─── */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 1.5 }}>
              {/* Header */}
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">الحضور</Typography>
                <Chip
                  label={`${stats.present} / ${stats.total}`}
                  color="primary"
                  size="small"
                  variant="outlined"
                  sx={{ fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace" }}
                />
              </Stack>

              <LinearProgress
                variant="determinate"
                value={stats.total > 0 ? (stats.present / stats.total) * 100 : 0}
                color="primary"
                sx={{ height: 6, borderRadius: 3, bgcolor: 'rgba(27, 63, 122, 0.15)' }}
              />

              {/* Tabs */}
              <ToggleButtonGroup
                value={attendTab}
                exclusive
                onChange={(_e, v) => { if (v) setAttendTab(v); }}
                size="small"
                fullWidth
                sx={{
                  '& .MuiToggleButton-root': {
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '0.78rem',
                    py: 0.75,
                  },
                }}
              >
                <ToggleButton value="present">
                  حاضر ({stats.present}{stats.flagged > 0 ? `+${stats.flagged}` : ''})
                </ToggleButton>
                <ToggleButton value="all">الكل ({stats.total})</ToggleButton>
                <ToggleButton value="rejected">المرفوضة ({stats.rejected})</ToggleButton>
              </ToggleButtonGroup>

              {/* Student list */}
              <Box sx={{ flex: 1, overflow: 'auto', maxHeight: { xs: 400, lg: 500 } }}>
                {attendTab === 'rejected' ? (
                  live.rejected.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ pt: 1 }}>
                      لا توجد محاولات مرفوضة.
                    </Typography>
                  ) : (
                    <List dense disablePadding>
                      {live.rejected.map((r, i) => (
                        <ListItem
                          key={`${r.studentId}-${i}`}
                          sx={{
                            borderRadius: 2,
                            mb: 0.5,
                            bgcolor: 'error.light',
                            px: 1.5,
                            alignItems: 'flex-start',
                          }}
                        >
                          <ListItemAvatar sx={{ minWidth: 42 }}>
                            <Avatar name={r.fullName} size={30} />
                          </ListItemAvatar>
                          <ListItemText
                            primary={r.fullName}
                            secondary={
                              <>
                                <Typography component="span" variant="caption" color="text.secondary">
                                  {formatTime(r.submittedAt)}
                                  {' · '}{r.universityNumber}
                                </Typography>
                                <br />
                                <Chip
                                  label={`${r.code} — ${r.reason}`}
                                  size="small"
                                  color="error"
                                  variant="outlined"
                                  sx={{ mt: 0.5, fontSize: '0.7rem', height: 22 }}
                                />
                              </>
                            }
                            slotProps={{
                              primary: { variant: 'body2', sx: { fontWeight: 600 } },
                            }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )
                ) : visibleRecords.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ pt: 1 }}>
                    بانتظار تسجيل الطلاب…
                  </Typography>
                ) : (
                  <List dense disablePadding>
                    {visibleRecords
                      .slice()
                      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
                      .map((r) => (
                        <ListItem
                          key={r.id}
                          sx={{
                            borderRadius: 2,
                            mb: 0.5,
                            bgcolor: r.status === 'FLAGGED' ? 'warning.light' : 'transparent',
                            px: 1.5,
                          }}
                          secondaryAction={<Score value={r.verificationScore} />}
                        >
                          <ListItemAvatar sx={{ minWidth: 42 }}>
                            <Avatar name={r.fullName} size={30} />
                          </ListItemAvatar>
                          <ListItemText
                            primary={r.fullName}
                            secondary={
                              <>
                                {formatTime(r.submittedAt)}
                                {' · '}
                                {r.qrValid ? '✓QR' : '✗QR'}
                                {' '}
                                {r.soundValid ? '✓Sound' : '✗Sound'}
                                {typeof r.distanceMeters === 'number' && ` · ${Math.round(r.distanceMeters)}m`}
                                {r.reason && (
                                  <>
                                    <br />
                                    <Chip
                                      label={r.reason}
                                      size="small"
                                      color="warning"
                                      variant="outlined"
                                      sx={{ mt: 0.5, fontSize: '0.7rem', height: 22 }}
                                    />
                                  </>
                                )}
                              </>
                            }
                            slotProps={{
                              primary: { variant: 'body2', sx: { fontWeight: 600 } },
                              secondary: { variant: 'caption' },
                            }}
                          />
                        </ListItem>
                      ))}
                  </List>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ─── Fullscreen QR Dialog ─── */}
      <Dialog
        open={fullscreen && !!qr.token}
        onClose={() => setFullscreen(false)}
        fullScreen
        slotProps={{
          paper: {
            sx: {
              bgcolor: 'background.default',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            },
          },
        }}
      >
        <IconButton
          onClick={() => setFullscreen(false)}
          sx={{ position: 'absolute', top: 16, right: 16 }}
        >
          <Icons.X sx={{ fontSize: 28 }} />
        </IconButton>

        {qr.token && (
          <>
            <Box sx={{ borderRadius: 3, overflow: 'hidden', bgcolor: 'background.paper', p: 2 }}>
              <QRCanvas value={qr.token.qrPayload} size={560} />
            </Box>
            <Typography
              variant="h2"
              sx={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontWeight: 700,
                color: cntWarn ? 'error.main' : 'text.primary',
              }}
            >
              00:{String(countdown).padStart(2, '0')}
            </Typography>
            <Typography
              variant="h3"
              sx={{ fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 2 }}
            >
              {qr.token.soundToken}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {session.group?.name} · {session.classroom?.name} · {emitterOn ? 'بث الصوت مفعل' : 'الصوت مكتوم'}
            </Typography>
          </>
        )}
      </Dialog>
    </Box>
  );
}
