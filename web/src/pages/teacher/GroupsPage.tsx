import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { alpha, useTheme } from '@mui/material/styles';
import { listMyGroups } from '../../lib/api/teacher.js';
import { listSessions } from '../../lib/api/sessions.js';
import type { GroupScheduleSlot, SessionListItem, TeacherGroup } from '../../lib/api/types.js';
import { Btn, Pill, StatCard, Spinner } from '../../components/ui.js';
import * as Icons from '../../components/Icons.js';
import i18n, { getLocale } from '../../lib/ar.js';
import { formatDate, formatDateTime, formatTime } from '../../lib/formatDate.js';
import { useAppSelector } from '../../store/hooks.js';

type FilterMode = 'all' | 'live' | 'today';

type DayKey = 'SAT' | 'SUN' | 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI';

interface GroupStats {
  group: TeacherGroup;
  liveSession: SessionListItem | null;
  lastSession: SessionListItem | null;
  totalSessions: number;
  weekSessions: number;
  lastAttendancePct: number | null;
  todaySlots: GroupScheduleSlot[];
  nextSlotLabel: string | null;
}

const th = i18n.teacherHome;

function todayDayKey(): DayKey {
  const map: Record<number, DayKey> = {
    6: 'SAT',
    0: 'SUN',
    1: 'MON',
    2: 'TUE',
    3: 'WED',
    4: 'THU',
    5: 'FRI',
  };
  return map[new Date().getDay()] ?? 'MON';
}

function formatScheduleTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return formatTime(d, { hour: 'numeric', minute: '2-digit' });
}

function formatSessionDate(iso: string | null): string {
  if (!iso) return '—';
  return formatDate(iso);
}

function groupTypeLabel(type: string | null | undefined): string | null {
  if (!type) return null;
  const key = type as keyof typeof i18n.groups.types;
  return i18n.groups.types[key] ?? type;
}

function computeStats(group: TeacherGroup, sessions: SessionListItem[]): GroupStats {
  const forGroup = sessions
    .filter((s) => s.groupId === group.id)
    .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());
  const live = forGroup.find((s) => s.state === 'ACTIVE') ?? null;
  const last = forGroup.find((s) => s.state === 'ENDED') ?? forGroup[0] ?? null;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weekSessions = forGroup.filter((s) => new Date(s.startAt).getTime() >= weekAgo).length;

  let lastAttendancePct: number | null = null;
  const studentCount = group._count.students ?? 0;
  if (last && studentCount > 0) {
    lastAttendancePct = Math.round((last._count.records / studentCount) * 100);
  }

  const todayKey = todayDayKey();
  const todaySlots = (group.schedules ?? []).filter((s) => s.dayOfWeek === todayKey);
  const nextSlot = pickNextSlot(group.schedules ?? [], todayKey);

  return {
    group,
    liveSession: live,
    lastSession: last,
    totalSessions: forGroup.length,
    weekSessions,
    lastAttendancePct,
    todaySlots,
    nextSlotLabel: nextSlot,
  };
}

function pickNextSlot(slots: GroupScheduleSlot[], todayKey: DayKey): string | null {
  if (slots.length === 0) return null;
  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  const toMins = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  const today = slots
    .filter((s) => s.dayOfWeek === todayKey)
    .sort((a, b) => toMins(a.startTime) - toMins(b.startTime));
  const upcomingToday = today.find((s) => toMins(s.startTime) >= nowMins);
  if (upcomingToday) {
    return `${formatScheduleTime(upcomingToday.startTime)} – ${formatScheduleTime(upcomingToday.endTime)}`;
  }
  const order: DayKey[] = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'];
  const idx = order.indexOf(todayKey);
  for (let i = 1; i <= 7; i += 1) {
    const day = order[(idx + i) % 7];
    const daySlots = slots.filter((s) => s.dayOfWeek === day).sort((a, b) => toMins(a.startTime) - toMins(b.startTime));
    if (daySlots[0]) {
      const dayLabel = i18n.days[day as keyof typeof i18n.days] ?? day;
      return `${dayLabel} ${formatScheduleTime(daySlots[0].startTime)}`;
    }
  }
  return null;
}

/** SmartAttend brand — navy + faded copper only */
const BRAND = {
  navy: '#1B3F7A',
  copper: '#A28367',
  white: '#FFFFFF',
} as const;

export default function TeacherGroupsPage() {
  const theme = useTheme();
  const user = useAppSelector((s) => s.auth.user);
  const [stats, setStats] = useState<GroupStats[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  useEffect(() => {
    Promise.all([listMyGroups(), listSessions()])
      .then(([groups, sessions]) => setStats(groups.map((g) => computeStats(g, sessions))))
      .catch((e) => setErr(e instanceof Error ? e.message : i18n.loadFailed));
  }, []);

  const aggregates = useMemo(() => {
    if (!stats) return null;
    const liveCount = stats.filter((s) => s.liveSession).length;
    const students = stats.reduce((n, s) => n + s.group._count.students, 0);
    const weekSessions = stats.reduce((n, s) => n + s.weekSessions, 0);
    return { groups: stats.length, liveCount, students, weekSessions };
  }, [stats]);

  const liveSessions = useMemo(
    () => (stats ?? []).filter((s) => s.liveSession).map((s) => ({ stats: s, session: s.liveSession! })),
    [stats],
  );

  const filtered = useMemo(() => {
    if (!stats) return [];
    const q = search.trim().toLowerCase();
    return stats.filter((s) => {
      if (filter === 'live' && !s.liveSession) return false;
      if (filter === 'today' && s.todaySlots.length === 0) return false;
      if (!q) return true;
      const courseCode = s.group.course?.code?.toLowerCase() ?? '';
      const courseName = s.group.course?.name?.toLowerCase() ?? '';
      return (
        s.group.name.toLowerCase().includes(q) ||
        courseCode.includes(q) ||
        courseName.includes(q)
      );
    });
  }, [stats, search, filter]);

  return (
    <Box>
      {/* Hero */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          p: { xs: 2.5, sm: 3 },
          borderRadius: '14px',
          background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.main} 100%)`,
          color: BRAND.white,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Box>
            <Typography variant="overline" sx={{ opacity: 0.85, letterSpacing: 1.2 }}>
              {i18n.users.roles.TEACHER}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
              {user ? th.greeting(user.fullName) : th.title}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.9 }}>
              {th.subtitle}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Link to="/teacher/sessions" style={{ textDecoration: 'none', color: 'inherit' }}>
              <Btn variant="accent" sx={{ bgcolor: 'background.paper', color: 'primary.main', '&:hover': { bgcolor: 'grey.100' } }}>
                <Icons.Plus sx={{ fontSize: 16 }} />
                {th.newSession}
              </Btn>
            </Link>
            <Link to="/teacher/sessions" style={{ textDecoration: 'none', color: 'inherit' }}>
              <Btn
                variant="secondary"
                sx={{
                  borderColor: alpha('#fff', 0.5),
                  color: '#fff',
                  '&:hover': { bgcolor: alpha('#fff', 0.12), color: '#fff' },
                  '& .MuiSvgIcon-root': { color: 'inherit' },
                }}
              >
                <Icons.Clock sx={{ fontSize: 16 }} />
                {th.sessionHistory}
              </Btn>
            </Link>
          </Stack>
        </Stack>
      </Paper>

      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

      {!stats && !err && (
        <Box sx={{ textAlign: 'center', py: 6 }}><Spinner /></Box>
      )}

      {aggregates && stats && stats.length > 0 && (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: th.kpiGroups, value: aggregates.groups, icon: Icons.Layers, bg: 'primary.light', fg: 'primary.dark' },
              { label: th.kpiStudents, value: aggregates.students, icon: Icons.GraduationCap, bg: alpha(BRAND.copper, 0.18), fg: BRAND.navy },
              { label: th.kpiLive, value: aggregates.liveCount, icon: Icons.Radio, bg: aggregates.liveCount > 0 ? alpha(BRAND.copper, 0.22) : 'action.hover', fg: aggregates.liveCount > 0 ? BRAND.navy : 'text.secondary' },
              { label: th.kpiWeekSessions, value: aggregates.weekSessions, icon: Icons.TrendingUp, bg: 'success.light', fg: 'success.dark' },
            ].map((k) => (
              <Grid key={k.label} size={{ xs: 6, md: 3 }}>
                <StatCard label={k.label} value={String(k.value)} icon={<k.icon sx={{ fontSize: 15 }} />} iconBg={k.bg} iconColor={k.fg} />
              </Grid>
            ))}
          </Grid>

          {liveSessions.length > 0 && (
            <Paper
              variant="outlined"
              sx={{
                mb: 3,
                p: 2,
                borderRadius: 3,
                border: '1px solid',
                borderColor: alpha(BRAND.copper, 0.35),
                bgcolor: alpha(BRAND.copper, 0.06),
                backgroundImage: 'none',
              }}
            >
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.5 }}>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: BRAND.white,
                    boxShadow: `0 0 0 2px ${BRAND.navy}`,
                    animation: 'pulse 1.4s ease-in-out infinite',
                    '@keyframes pulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.35 } },
                  }}
                />
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {th.liveBanner(liveSessions.length)}
                </Typography>
              </Stack>
              <Stack spacing={1}>
                {liveSessions.map(({ stats: s, session }) => (
                  <Stack
                    key={session.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    sx={{
                      alignItems: { sm: 'center' },
                      justifyContent: 'space-between',
                      p: 1.25,
                      borderRadius: 2,
                      bgcolor: 'background.paper',
                    }}
                  >
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{s.group.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {th.inRoom(session.classroom.name)} · {th.startedAt(formatDateTime(session.startAt))}
                      </Typography>
                    </Box>
                    <Link to={`/teacher/sessions/${session.id}/live`} style={{ textDecoration: 'none' }}>
                      <Btn variant="accent">
                        <Icons.Radio sx={{ fontSize: 14 }} />
                        {th.openLive}
                      </Btn>
                    </Link>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          )}

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            sx={{ mb: 2.5, alignItems: { md: 'center' } }}
          >
            <TextField
              size="small"
              placeholder={th.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ flex: 1, maxWidth: { md: 360 } }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Icons.FilterList sx={{ fontSize: 18, color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <ToggleButtonGroup
              size="small"
              exclusive
              value={filter}
              onChange={(_, v) => v && setFilter(v)}
            >
              <ToggleButton value="all">{th.filterAll}</ToggleButton>
              <ToggleButton value="live">
                <Icons.Radio sx={{ fontSize: 14, mr: 0.5 }} />
                {th.filterLive}
              </ToggleButton>
              <ToggleButton value="today">
                <Icons.CalendarMonth sx={{ fontSize: 14, mr: 0.5 }} />
                {th.filterToday}
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </>
      )}

      {stats && stats.length === 0 && (
        <Paper variant="outlined" sx={{ borderRadius: 3, textAlign: 'center', py: 8, px: 3 }}>
          <Icons.Layers sx={{ fontSize: 56, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" sx={{ mb: 1, fontWeight: 700 }}>{th.noGroupsTitle}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 400, mx: 'auto' }}>
            {th.noGroupsDesc}
          </Typography>
        </Paper>
      )}

      {stats && stats.length > 0 && filtered.length === 0 && (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>{th.noMatch}</Typography>
      )}

      {filtered.length > 0 && (
        <Grid container spacing={2.5}>
          {filtered.map((s) => (
            <Grid key={s.group.id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <GroupCard item={s} />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}

function GroupCard({ item }: { item: GroupStats }) {
  const theme = useTheme();
  const { group, liveSession, lastSession, totalSessions, lastAttendancePct, todaySlots, nextSlotLabel } = item;
  const code = group.course?.code ?? group.name.split('—')[0]?.trim() ?? group.name.slice(0, 6);
  const typeLabel = groupTypeLabel(group.groupType);
  const sessionsLabel = getLocale() === 'ar' ? 'الجلسات' : 'Sessions';
  const metaLine = [typeLabel, group.groupNumber ? `#${group.groupNumber}` : null].filter(Boolean).join(' · ');

  const scheduleHint = liveSession
    ? null
    : todaySlots.length > 0
      ? `${th.classToday}: ${todaySlots.map((s) => formatScheduleTime(s.startTime)).join(', ')}`
      : nextSlotLabel
        ? `${th.nextClass}: ${nextSlotLabel}`
        : null;

  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '16px',
        border: '1px solid',
        borderColor: liveSession ? alpha(BRAND.copper, 0.45) : 'divider',
        bgcolor: 'background.paper',
        overflow: 'hidden',
        transition: 'box-shadow 0.22s ease, transform 0.22s ease, border-color 0.22s ease',
        ...(liveSession && {
          boxShadow: `0 0 0 1px ${alpha(BRAND.copper, 0.2)}`,
        }),
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: liveSession
            ? `0 12px 28px ${alpha(BRAND.copper, 0.22)}`
            : `0 12px 28px ${alpha(theme.palette.common.black, 0.08)}`,
        },
      }}
    >
      <Box
        sx={{
          px: 2,
          pt: 2,
          pb: 1.75,
          bgcolor: liveSession ? BRAND.white : alpha(BRAND.navy, 0.04),
          backgroundImage: 'none',
          borderBottom: '1px solid',
          borderColor: alpha(BRAND.copper, 0.14),
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '12px',
                bgcolor: BRAND.navy,
                backgroundImage: 'none',
                color: BRAND.white,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.65rem',
                letterSpacing: 0.4,
                flexShrink: 0,
                boxShadow: `0 4px 14px ${alpha(BRAND.navy, 0.28)}`,
              }}
            >
              {code.slice(0, 6)}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="subtitle1"
                noWrap
                sx={{
                  fontWeight: 700,
                  lineHeight: 1.35,
                  color: liveSession ? BRAND.navy : undefined,
                }}
              >
                {group.name}
              </Typography>
              {group.course?.name && (
                <Typography
                  variant="body2"
                  noWrap
                  sx={{
                    mt: 0.25,
                    color: liveSession ? alpha(BRAND.navy, 0.88) : 'text.secondary',
                  }}
                >
                  {group.course.name}
                </Typography>
              )}
              {metaLine && (
                <Typography
                  variant="caption"
                  sx={{
                    mt: 0.5,
                    display: 'block',
                    fontWeight: 500,
                    color: liveSession ? alpha(BRAND.navy, 0.78) : 'text.secondary',
                  }}
                >
                  {metaLine}
                </Typography>
              )}
            </Box>
          </Stack>
          {liveSession && (
            <Pill tone="live">
              <Icons.Radio sx={{ fontSize: 9 }} />
              {th.liveNow}
            </Pill>
          )}
        </Stack>
      </Box>

      <CardContent
        sx={{
          p: 2,
          pt: 1.75,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.75,
          '&:last-child': { pb: 2 },
        }}
      >
        {scheduleHint && (
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
              py: 1,
              px: 1.25,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.primary.main, 0.06),
              border: '1px solid',
              borderColor: alpha(theme.palette.primary.main, 0.1),
            }}
          >
            <Icons.CalendarMonth sx={{ fontSize: 18, color: 'primary.main', flexShrink: 0 }} />
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.4 }}>
              {scheduleHint}
            </Typography>
          </Stack>
        )}

        <Stack direction="row" spacing={1.25}>
          {[
            { label: i18n.groups.students, value: group._count.students, icon: Icons.GraduationCap, main: BRAND.navy, light: alpha(BRAND.navy, 0.12) },
            { label: sessionsLabel, value: totalSessions, icon: Icons.Layers, main: BRAND.copper, light: alpha(BRAND.copper, 0.2) },
          ].map((m) => (
            <Box
              key={m.label}
              sx={{
                flex: 1,
                p: 1.25,
                borderRadius: 2,
                bgcolor: alpha(m.main, 0.06),
                border: '1px solid',
                borderColor: alpha(m.main, 0.12),
              }}
            >
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 0.75 }}>
                <Box
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: 1.5,
                    bgcolor: m.light,
                    color: m.main,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <m.icon sx={{ fontSize: 15 }} />
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {m.label}
                </Typography>
              </Stack>
              <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1, pl: 0.25 }}>
                {m.value}
              </Typography>
            </Box>
          ))}
        </Stack>

        {lastAttendancePct !== null && lastSession ? (
          <Box
            sx={{
              p: 1.25,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.success.main, 0.06),
              border: '1px solid',
              borderColor: alpha(theme.palette.success.main, 0.12),
            }}
          >
            <Stack direction="row" sx={{ mb: 0.75, justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {th.lastAttendance}
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'success.dark' }}>
                {lastAttendancePct}%
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={Math.min(100, lastAttendancePct)}
              color="success"
              sx={{
                height: 6,
                borderRadius: 99,
                bgcolor: alpha(theme.palette.success.main, 0.15),
                '& .MuiLinearProgress-bar': { borderRadius: 99 },
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, display: 'block' }}>
              {th.lastSession}: {formatSessionDate(lastSession.startAt)}
            </Typography>
          </Box>
        ) : totalSessions === 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: 'center', py: 0.5, fontStyle: 'italic' }}
          >
            {th.noSessionsYet}
          </Typography>
        ) : null}

        <Box sx={{ flexGrow: 1, minHeight: 4 }} />

        <Stack direction="row" spacing={1} sx={{ pt: 0.25 }}>
          {liveSession ? (
            <Link
              to={`/teacher/sessions/${liveSession.id}/live`}
              style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}
            >
              <Btn variant="accent" full>
                <Icons.Radio sx={{ fontSize: 14 }} />
                {th.openLive}
              </Btn>
            </Link>
          ) : (
            <Link
              to={`/teacher/sessions?groupId=${group.id}`}
              style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}
            >
              <Btn variant="primary" full>
                <Icons.Play sx={{ fontSize: 14 }} />
                {th.startSession}
              </Btn>
            </Link>
          )}
          <Tooltip title={th.viewHistory}>
            <Link to={`/teacher/sessions?groupId=${group.id}`} style={{ color: 'inherit' }}>
              <IconButton
                size="small"
                aria-label={th.viewHistory}
                sx={{
                  width: 40,
                  height: 40,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: '12px',
                  bgcolor: 'action.hover',
                  '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08) },
                }}
              >
                <Icons.Clock sx={{ fontSize: 18 }} />
              </IconButton>
            </Link>
          </Tooltip>
        </Stack>
      </CardContent>
    </Card>
  );
}
