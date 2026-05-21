import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Stack from '@mui/material/Stack';
import { useTheme, alpha } from '@mui/material/styles';
import * as Icons from './Icons.js';
import ar from '../lib/ar.js';
import type { StudentScheduleGroup } from '../lib/api/admin.js';

const DAYS = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU'] as const;
export type ScheduleDayKey = (typeof DAYS)[number];

const DAY_SHORT: Record<ScheduleDayKey, string> = {
  SAT: 'SAT',
  SUN: 'SUN',
  MON: 'MON',
  TUE: 'TUE',
  WED: 'WED',
  THU: 'THU',
};

export type CourseColor = { bg: string; border: string; text: string; accent: string };

export const COURSE_COLORS: CourseColor[] = [
  { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af', accent: '#3b82f6' },
  { bg: '#ecfdf5', border: '#6ee7b7', text: '#065f46', accent: '#10b981' },
  { bg: '#fffbeb', border: '#fcd34d', text: '#92400e', accent: '#f59e0b' },
  { bg: '#fdf2f8', border: '#f9a8d4', text: '#9d174d', accent: '#ec4899' },
  { bg: '#f5f3ff', border: '#c4b5fd', text: '#5b21b6', accent: '#8b5cf6' },
  { bg: '#fff7ed', border: '#fdba74', text: '#9a3412', accent: '#f97316' },
  { bg: '#ecfeff', border: '#67e8f9', text: '#155e75', accent: '#06b6d4' },
  { bg: '#f0fdf4', border: '#86efac', text: '#166534', accent: '#22c55e' },
];

const PX_PER_MIN = 1.15;
const TIME_COL_W = 56;
const HEADER_H = 52;
const BREAK_HOUR = 12;

export type ScheduleSlot = {
  slotId: string;
  dayOfWeek: ScheduleDayKey;
  startTime: string;
  endTime: string;
  group: StudentScheduleGroup;
};

function timeToMinutes(t: string) {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function formatTime24(t: string) {
  const [h, m] = t.split(':').map(Number);
  return `${String(h ?? 0).padStart(2, '0')}:${String(m ?? 0).padStart(2, '0')}`;
}

function formatTimeDisplay(t: string) {
  const [h, m] = t.split(':').map(Number);
  const hour = h ?? 0;
  const ampm = hour < 12 ? 'ص' : 'م';
  const display = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${display}:${String(m ?? 0).padStart(2, '0')} ${ampm}`;
}

function saturdayOfWeek(base: Date, weekOffset: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + weekOffset * 7);
  const daysSinceSat = (d.getDay() + 1) % 7;
  d.setDate(d.getDate() - daysSinceSat);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dateForDay(weekStart: Date, day: ScheduleDayKey): Date {
  const d = new Date(weekStart);
  d.setDate(d.getDate() + DAYS.indexOf(day));
  return d;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function slotCoversMinute(slot: ScheduleSlot, minute: number) {
  const s = timeToMinutes(slot.startTime);
  const e = timeToMinutes(slot.endTime);
  return minute >= s && minute < e;
}

type WeeklyScheduleCalendarProps = {
  slots: ScheduleSlot[];
  courseColorMap: Map<string, CourseColor>;
};

export default function WeeklyScheduleCalendar({ slots, courseColorMap }: WeeklyScheduleCalendarProps) {
  const theme = useTheme();
  const sv = ar.groups.scheduleView;
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [weekOffset, setWeekOffset] = useState(0);
  const [courseFilter, setCourseFilter] = useState<string>('all');

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const weekStart = useMemo(() => saturdayOfWeek(today, weekOffset), [today, weekOffset]);

  const weekLabel = useMemo(() => {
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 5);
    const fmt = (d: Date) =>
      d.toLocaleDateString(getLocaleDateLang(), { day: 'numeric', month: 'short', year: 'numeric' });
    return `${fmt(weekStart)} – ${fmt(end)}`;
  }, [weekStart]);

  const courses = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of slots) {
      const id = s.group.course?.id ?? s.group.id;
      const name = s.group.course?.name ?? s.group.name;
      if (!map.has(id)) map.set(id, name);
    }
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [slots]);

  const filteredSlots = useMemo(
    () => (courseFilter === 'all' ? slots : slots.filter((s) => (s.group.course?.id ?? s.group.id) === courseFilter)),
    [slots, courseFilter],
  );

  const todayKey = useMemo((): ScheduleDayKey | null => {
    const js = today.getDay();
    const map: Record<number, ScheduleDayKey> = { 6: 'SAT', 0: 'SUN', 1: 'MON', 2: 'TUE', 3: 'WED', 4: 'THU' };
    return weekOffset === 0 ? map[js] ?? null : null;
  }, [today, weekOffset]);

  const classesToday = useMemo(() => {
    if (!todayKey) return 0;
    return filteredSlots.filter((s) => s.dayOfWeek === todayKey).length;
  }, [filteredSlots, todayKey]);

  const { minMin, maxMin, hourLabels, gridHeight, showBreak } = useMemo(() => {
    let min = 8 * 60;
    let max = 17 * 60;
    for (const s of filteredSlots) {
      min = Math.min(min, timeToMinutes(s.startTime));
      max = Math.max(max, timeToMinutes(s.endTime));
    }
    min = Math.floor(min / 60) * 60;
    max = Math.ceil(max / 60) * 60;
    if (max <= min) max = min + 4 * 60;
    const labels: number[] = [];
    for (let h = min / 60; h <= max / 60; h++) labels.push(h);
    const breakMinute = BREAK_HOUR * 60;
    const hasClassAtBreak = filteredSlots.some((s) => slotCoversMinute(s, breakMinute));
    return {
      minMin: min,
      maxMin: max,
      hourLabels: labels,
      gridHeight: (max - min) * PX_PER_MIN,
      showBreak: breakMinute >= min && breakMinute < max && !hasClassAtBreak,
    };
  }, [filteredSlots]);

  const nowLineTop = useMemo(() => {
    if (weekOffset !== 0 || !todayKey) return null;
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    if (mins < minMin || mins > maxMin) return null;
    return (mins - minMin) * PX_PER_MIN;
  }, [weekOffset, todayKey, minMin, maxMin]);

  const slotsByDay = useMemo(() => {
    const m = new Map<ScheduleDayKey, ScheduleSlot[]>();
    DAYS.forEach((d) => m.set(d, []));
    for (const s of filteredSlots) {
      const list = m.get(s.dayOfWeek);
      if (list) list.push(s);
    }
    for (const d of DAYS) {
      m.get(d)?.sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return m;
  }, [filteredSlots]);

  if (filteredSlots.length === 0) {
    return (
      <Paper variant="outlined" sx={{ borderRadius: 3, p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">{sv.noClassesWeek}</Typography>
      </Paper>
    );
  }

  return (
    <Paper
      elevation={0}
      variant="outlined"
      sx={{
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: alpha(theme.palette.background.default, 0.6),
      }}
    >
      {/* Toolbar */}
      <Box
        sx={{
          px: 2,
          py: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={view}
            onChange={(_, v) => v && setView(v)}
          >
            <ToggleButton value="list" sx={{ gap: 0.75, px: 1.5 }}>
              <Icons.ViewList sx={{ fontSize: 18 }} />
              {sv.list}
            </ToggleButton>
            <ToggleButton value="calendar" sx={{ gap: 0.75, px: 1.5 }}>
              <Icons.CalendarMonth sx={{ fontSize: 18 }} />
              {sv.calendar}
            </ToggleButton>
          </ToggleButtonGroup>

          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
            <IconButton size="small" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Previous week">
              <Icons.ChevronLeft />
            </IconButton>
            <Chip label={weekLabel} variant="outlined" sx={{ fontWeight: 600, borderRadius: 2 }} />
            <IconButton size="small" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Next week">
              <Icons.ChevronRight />
            </IconButton>
            {weekOffset !== 0 && (
              <Chip
                label={sv.today}
                size="small"
                onClick={() => setWeekOffset(0)}
                sx={{ cursor: 'pointer', fontWeight: 600 }}
                color="primary"
                variant="outlined"
              />
            )}
          </Stack>

          <Box sx={{ flex: 1 }} />

          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {weekOffset === 0 && todayKey ? sv.classesToday(classesToday) : sv.classesWeek(filteredSlots.length)}
          </Typography>

          {courses.length > 1 && (
            <TextField
              select
              size="small"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              sx={{ minWidth: 160 }}
              slotProps={{ input: { sx: { fontSize: '0.8rem' } } }}
            >
              <MenuItem value="all">{sv.allCourses}</MenuItem>
              {courses.map((c) => (
                <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
              ))}
            </TextField>
          )}
        </Stack>
      </Box>

      {view === 'list' ? (
        <Box sx={{ p: 2 }}>
          <Stack spacing={1.25}>
            {DAYS.map((d) => {
              const daySlots = slotsByDay.get(d) ?? [];
              if (daySlots.length === 0) return null;
              const dayDate = dateForDay(weekStart, d);
              const isToday = weekOffset === 0 && isSameDay(dayDate, today);
              return (
                <Box key={d}>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 700,
                      mb: 1,
                      color: isToday ? 'primary.main' : 'text.primary',
                    }}
                  >
                    {ar.days[d]} · {dayDate.getDate()}
                    {isToday && (
                      <Chip label={sv.today} size="small" color="primary" sx={{ ml: 1, height: 20 }} />
                    )}
                  </Typography>
                  <Stack spacing={1}>
                    {daySlots.map((slot) => (
                      <SlotCard
                        key={slot.slotId}
                        slot={slot}
                        color={courseColorMap.get(slot.group.course?.id ?? slot.group.id) ?? COURSE_COLORS[0]!}
                        compact
                      />
                    ))}
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        </Box>
      ) : (
        <Box sx={{ overflowX: 'auto', p: { xs: 1, sm: 2 } }}>
          <Box sx={{ minWidth: 720, position: 'relative' }}>
            {/* Day headers */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `${TIME_COL_W}px repeat(${DAYS.length}, 1fr)`,
                mb: 0.5,
              }}
            >
              <Box />
              {DAYS.map((d) => {
                const dayDate = dateForDay(weekStart, d);
                const isToday = weekOffset === 0 && isSameDay(dayDate, today);
                return (
                  <Box
                    key={d}
                    sx={{
                      textAlign: 'center',
                      py: 1.25,
                      borderRadius: 2,
                      bgcolor: isToday ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: isToday ? 'primary.main' : 'text.secondary',
                        display: 'block',
                      }}
                    >
                      {DAY_SHORT[d]}
                    </Typography>
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 800, color: isToday ? 'primary.main' : 'text.primary' }}
                    >
                      {dayDate.getDate()}
                    </Typography>
                  </Box>
                );
              })}
            </Box>

            {/* Grid + events */}
            <Box sx={{ display: 'grid', gridTemplateColumns: `${TIME_COL_W}px repeat(${DAYS.length}, 1fr)`, position: 'relative' }}>
              {/* Time labels column */}
              <Box sx={{ position: 'relative', height: gridHeight }}>
                {hourLabels.map((h) => {
                  const top = (h * 60 - minMin) * PX_PER_MIN;
                  return (
                    <Typography
                      key={h}
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        position: 'absolute',
                        top: top - 8,
                        right: 4,
                        fontSize: 11,
                        fontWeight: 500,
                      }}
                    >
                      {String(h).padStart(2, '0')}:00
                    </Typography>
                  );
                })}
                {nowLineTop != null && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: nowLineTop,
                      right: 0,
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: 'primary.main',
                      transform: 'translateY(-50%)',
                      zIndex: 4,
                    }}
                  />
                )}
              </Box>

              {/* Day columns */}
              {DAYS.map((d) => {
                const dayDate = dateForDay(weekStart, d);
                const isToday = weekOffset === 0 && isSameDay(dayDate, today);
                const daySlots = slotsByDay.get(d) ?? [];
                return (
                  <Box
                    key={d}
                    sx={{
                      position: 'relative',
                      height: gridHeight,
                      borderLeft: 1,
                      borderColor: 'divider',
                      bgcolor: isToday ? alpha(theme.palette.primary.main, 0.03) : 'background.paper',
                      borderRadius: isToday ? '0 0 8px 8px' : 0,
                    }}
                  >
                    {/* Hour lines */}
                    {hourLabels.map((h) => (
                      <Box
                        key={h}
                        sx={{
                          position: 'absolute',
                          top: (h * 60 - minMin) * PX_PER_MIN,
                          left: 0,
                          right: 0,
                          borderTop: 1,
                          borderColor: alpha(theme.palette.divider, 0.7),
                          pointerEvents: 'none',
                        }}
                      />
                    ))}

                    {/* Break band */}
                    {showBreak && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: (BREAK_HOUR * 60 - minMin) * PX_PER_MIN,
                          left: 4,
                          right: 4,
                          height: 60 * PX_PER_MIN,
                          borderRadius: 1.5,
                          background: `repeating-linear-gradient(
                            -45deg,
                            ${alpha(theme.palette.action.hover, 0.35)},
                            ${alpha(theme.palette.action.hover, 0.35)} 6px,
                            transparent 6px,
                            transparent 12px
                          )`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          pointerEvents: 'none',
                          zIndex: 1,
                        }}
                      >
                        <Chip
                          icon={<Icons.Coffee sx={{ fontSize: '16px !important' }} />}
                          label={sv.breakTime}
                          size="small"
                          sx={{ bgcolor: 'background.paper', fontWeight: 600, fontSize: 11 }}
                        />
                      </Box>
                    )}

                    {/* Current time line */}
                    {isToday && nowLineTop != null && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: nowLineTop,
                          left: 0,
                          right: 0,
                          height: 2,
                          bgcolor: 'primary.main',
                          zIndex: 3,
                          pointerEvents: 'none',
                        }}
                      />
                    )}

                    {/* Class cards */}
                    {daySlots.map((slot) => {
                      const top = (timeToMinutes(slot.startTime) - minMin) * PX_PER_MIN;
                      const height = Math.max(
                        (timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime)) * PX_PER_MIN - 4,
                        56,
                      );
                      const colorKey = slot.group.course?.id ?? slot.group.id;
                      const color = courseColorMap.get(colorKey) ?? COURSE_COLORS[0]!;
                      return (
                        <Box
                          key={slot.slotId}
                          sx={{
                            position: 'absolute',
                            top: top + 2,
                            left: 6,
                            right: 6,
                            height,
                            zIndex: 2,
                          }}
                        >
                          <SlotCard slot={slot} color={color} />
                        </Box>
                      );
                    })}
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>
      )}
    </Paper>
  );
}

function SlotCard({
  slot,
  color,
  compact,
}: {
  slot: ScheduleSlot;
  color: CourseColor;
  compact?: boolean;
}) {
  const sv = ar.groups.scheduleView;
  const courseName = slot.group.course?.name ?? slot.group.name;
  const typeLabel =
    slot.group.groupType === 'practical'
      ? ar.groups.types.practical
      : slot.group.groupType === 'theoretical'
        ? ar.groups.types.theoretical
        : null;

  return (
    <Paper
      elevation={compact ? 1 : 2}
      sx={{
        height: compact ? 'auto' : '100%',
        minHeight: compact ? undefined : 56,
        p: compact ? 1.25 : 1,
        pl: compact ? 1.25 : 1.25,
        borderRadius: 2,
        bgcolor: color.bg,
        border: `1px solid ${color.border}`,
        boxShadow: compact ? undefined : '0 2px 8px rgba(0,0,0,0.06)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          bgcolor: color.accent,
          borderRadius: '4px 0 0 4px',
        }}
      />
      <Typography variant="caption" sx={{ color: color.text, fontWeight: 600, opacity: 0.85, pl: 1 }}>
        {formatTime24(slot.startTime)} – {formatTime24(slot.endTime)}
      </Typography>
      <Typography
        sx={{
          fontWeight: 700,
          fontSize: compact ? 13 : 12,
          color: color.text,
          lineHeight: 1.25,
          pl: 1,
          mt: 0.25,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: compact ? 'normal' : 'nowrap',
        }}
      >
        {courseName}
      </Typography>
      {slot.group.course?.code && (
        <Typography variant="caption" sx={{ color: color.text, opacity: 0.75, pl: 1 }}>
          {slot.group.course.code}
        </Typography>
      )}
      <Typography
        variant="caption"
        sx={{
          color: color.text,
          opacity: 0.8,
          pl: 1,
          flex: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {slot.group.teacher.fullName}
      </Typography>
      <Chip
        size="small"
        label={typeLabel ?? sv.scheduled}
        sx={{
          mt: 0.5,
          ml: 1,
          alignSelf: 'flex-start',
          height: 22,
          fontSize: 10,
          fontWeight: 700,
          bgcolor: alpha(color.accent, 0.12),
          color: color.text,
          border: `1px solid ${alpha(color.border, 0.6)}`,
        }}
      />
    </Paper>
  );
}

function getLocaleDateLang(): string {
  if (typeof document !== 'undefined' && document.documentElement.lang === 'en') return 'en-US';
  return 'ar-SY-u-nu-latn';
}

/** Build flat slot list + color map from enrolled groups. */
export function buildScheduleSlots(groups: StudentScheduleGroup[]) {
  const courseColorMap = new Map<string, CourseColor>();
  const slots: ScheduleSlot[] = [];

  groups.forEach((g, i) => {
    const key = g.course?.id ?? g.id;
    if (!courseColorMap.has(key)) {
      courseColorMap.set(key, COURSE_COLORS[i % COURSE_COLORS.length]!);
    }
    for (const sch of g.schedules) {
      if (!DAYS.includes(sch.dayOfWeek as ScheduleDayKey)) continue;
      slots.push({
        slotId: sch.id,
        dayOfWeek: sch.dayOfWeek as ScheduleDayKey,
        startTime: sch.startTime,
        endTime: sch.endTime,
        group: g,
      });
    }
  });

  return { slots, courseColorMap };
}

export { formatTimeDisplay, DAYS as SCHEDULE_DAYS };
