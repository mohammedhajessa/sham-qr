import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Grid from '@mui/material/Grid';
import { getStudentSchedule, type StudentSchedule } from '../../lib/api/admin.js';
import { Pill, Spinner, Avatar } from '../../components/ui.js';
import { Btn } from '../../components/ui.js';
import WeeklyScheduleCalendar, {
  buildScheduleSlots,
  formatTimeDisplay,
} from '../../components/WeeklyScheduleCalendar.js';
import ar from '../../lib/ar.js';

const semesterLabels: Record<string, string> = {
  '1': 'الفصل الأول',
  '2': 'الفصل الثاني',
  summer: 'الصيفي',
};

export default function StudentSchedulePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState<StudentSchedule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getStudentSchedule(id)
      .then(setSchedule)
      .catch((e) => setError(e instanceof Error ? e.message : 'حدث خطأ'))
      .finally(() => setLoading(false));
  }, [id]);

  const { slots, courseColorMap } = useMemo(
    () => (schedule ? buildScheduleSlots(schedule.groups) : { slots: [], courseColorMap: new Map() }),
    [schedule],
  );

  const sv = ar.groups.scheduleView;
  const hasSlots = slots.length > 0;

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Spinner />
      </Box>
    );
  }
  if (error) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }
  if (!schedule) return null;

  return (
    <>
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary">
            {ar.management}
          </Typography>
          <Typography variant="h1">{ar.groups.schedule_title}</Typography>
        </Box>
        <Btn variant="secondary" onClick={() => navigate('/admin/students')}>
          {sv.backToStudents}
        </Btn>
      </Box>

      <Card sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent sx={{ py: 2.5 }}>
          <Stack direction="row" spacing={3} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <Avatar name={schedule.fullName} size={56} />
            <Box sx={{ flex: 1, minWidth: 200 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {schedule.fullName}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {schedule.email}
              </Typography>
            </Box>
            <Grid container spacing={2} sx={{ maxWidth: 640 }}>
              <Grid size={{ xs: 6, sm: 4 }}>
                <InfoItem label="الرقم الجامعي" value={schedule.universityNumber} mono />
              </Grid>
              {schedule.college && (
                <Grid size={{ xs: 6, sm: 4 }}>
                  <InfoItem label="الكلية" value={schedule.college} />
                </Grid>
              )}
              {schedule.department && (
                <Grid size={{ xs: 6, sm: 4 }}>
                  <InfoItem label="القسم" value={schedule.department} />
                </Grid>
              )}
              {schedule.level && (
                <Grid size={{ xs: 6, sm: 4 }}>
                  <InfoItem label="السنة الدراسية" value={`سنة ${schedule.level}`} />
                </Grid>
              )}
              <Grid size={{ xs: 6, sm: 4 }}>
                <InfoItem label="عدد المواد" value={String(schedule.groups.length)} />
              </Grid>
            </Grid>
          </Stack>

          {hasSlots && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, flexWrap: 'wrap' }}>
              {[...courseColorMap.entries()].map(([key, color]) => {
                const g = schedule.groups.find((gr) => (gr.course?.id ?? gr.id) === key);
                const name = g?.course?.name ?? g?.name ?? key;
                return (
                  <Chip
                    key={key}
                    size="small"
                    label={name}
                    sx={{
                      bgcolor: color.bg,
                      color: color.text,
                      border: `1px solid ${color.border}`,
                      fontWeight: 600,
                    }}
                  />
                );
              })}
            </Stack>
          )}
        </CardContent>
      </Card>

      {hasSlots ? (
        <WeeklyScheduleCalendar slots={slots} courseColorMap={courseColorMap} />
      ) : (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          {sv.noClassesWeek}
        </Alert>
      )}

      <Typography variant="h6" sx={{ fontWeight: 700, mt: 4, mb: 1.5 }}>
        {sv.enrolledCourses}
      </Typography>
      {schedule.groups.length === 0 ? (
        <Typography color="text.secondary">{sv.noEnrolled}</Typography>
      ) : (
        <Stack spacing={1.25}>
          {schedule.groups.map((g) => {
            const colorKey = g.course?.id ?? g.id;
            const color = courseColorMap.get(colorKey);
            return (
              <Card
                key={g.id}
                variant="outlined"
                sx={{
                  borderRadius: 2.5,
                  borderColor: color?.border,
                  borderLeftWidth: 4,
                  borderLeftColor: color?.accent ?? color?.border,
                }}
              >
                <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                  <Box sx={{ flex: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.5 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 15 }}>
                        {g.course?.name ?? g.name}
                      </Typography>
                      {g.course && (
                        <Typography variant="caption" color="text.secondary">
                          {g.course.code}
                        </Typography>
                      )}
                      {g.groupType && <Pill tone="neutral">{ar.groups.types[g.groupType]}</Pill>}
                      {g.course?.semester && (
                        <Pill tone="neutral">{semesterLabels[g.course.semester] ?? g.course.semester}</Pill>
                      )}
                      {g.course?.creditHours && (
                        <Pill tone="neutral">{g.course.creditHours} ساعات</Pill>
                      )}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      المدرّس: <strong>{g.teacher.fullName}</strong>
                      {g.course?.department && <> · {g.course.department}</>}
                      {g.course?.college && <> · {g.course.college}</>}
                    </Typography>
                    {g.schedules.length > 0 && (
                      <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                        {g.schedules.map((s) => (
                          <Chip
                            key={s.id}
                            size="small"
                            label={`${ar.days[s.dayOfWeek as keyof typeof ar.days]} · ${formatTimeDisplay(s.startTime)} – ${formatTimeDisplay(s.endTime)}`}
                            sx={{
                              bgcolor: color?.bg,
                              border: `1px solid ${color?.border}`,
                              color: color?.text,
                              fontWeight: 600,
                              fontSize: 11,
                            }}
                          />
                        ))}
                      </Stack>
                    )}
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </>
  );
}

function InfoItem({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{ fontWeight: 600, ...(mono ? { fontFamily: "'IBM Plex Mono', monospace" } : {}) }}
      >
        {value}
      </Typography>
    </Box>
  );
}
