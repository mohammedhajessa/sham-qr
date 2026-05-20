import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getStudentSchedule, type StudentSchedule, type StudentScheduleGroup } from '../../lib/api/admin.js';
import { Pill, Spinner } from '../../components/ui.js';
import ar from '../../lib/ar.js';

const DAYS = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU'] as const;
type DayKey = (typeof DAYS)[number];

const COURSE_COLORS = [
  { bg: '#dbeafe', border: '#93c5fd', text: '#1e40af' },
  { bg: '#dcfce7', border: '#86efac', text: '#166534' },
  { bg: '#fef9c3', border: '#fde047', text: '#854d0e' },
  { bg: '#fce7f3', border: '#f9a8d4', text: '#9d174d' },
  { bg: '#ede9fe', border: '#c4b5fd', text: '#5b21b6' },
  { bg: '#ffedd5', border: '#fdba74', text: '#9a3412' },
  { bg: '#e0f2fe', border: '#7dd3fc', text: '#0c4a6e' },
  { bg: '#ecfdf5', border: '#6ee7b7', text: '#065f46' },
];

function timeToMinutes(t: string) {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number);
  const hour = h ?? 0;
  const ampm = hour < 12 ? 'ص' : 'م';
  const display = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${display}:${String(m ?? 0).padStart(2, '0')} ${ampm}`;
}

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

  if (loading) return <div className="shell-body" style={{ padding: 32, textAlign: 'center' }}><Spinner /></div>;
  if (error) return <div className="shell-body" style={{ padding: 32, color: 'var(--sa-danger)' }}>{error}</div>;
  if (!schedule) return null;

  // Assign a color per course id
  const courseColorMap = new Map<string, typeof COURSE_COLORS[number]>();
  schedule.groups.forEach((g, i) => {
    const key = g.course?.id ?? g.id;
    if (!courseColorMap.has(key)) {
      courseColorMap.set(key, COURSE_COLORS[i % COURSE_COLORS.length]!);
    }
  });

  // Build day → slots map
  type SlotEntry = { group: StudentScheduleGroup; startTime: string; endTime: string };
  const daySlots = new Map<DayKey, SlotEntry[]>();
  DAYS.forEach((d) => daySlots.set(d, []));
  for (const group of schedule.groups) {
    for (const sch of group.schedules) {
      const list = DAYS.includes(sch.dayOfWeek as DayKey) ? daySlots.get(sch.dayOfWeek as DayKey) : undefined;
      if (list) list.push({ group, startTime: sch.startTime, endTime: sch.endTime });
    }
  }

  // Compute time bounds for the grid (earliest start, latest end)
  let minMin = 8 * 60, maxMin = 18 * 60;
  for (const group of schedule.groups) {
    for (const sch of group.schedules) {
      minMin = Math.min(minMin, timeToMinutes(sch.startTime));
      maxMin = Math.max(maxMin, timeToMinutes(sch.endTime));
    }
  }
  const totalMins = maxMin - minMin;

  const semesterLabels: Record<string, string> = { '1': 'الفصل الأول', '2': 'الفصل الثاني', summer: 'الصيفي' };

  return (
    <>
      <div className="shell-header">
        <div>
          <div className="shell-subtitle">{ar.management}</div>
          <h1>{ar.groups.schedule_title}</h1>
        </div>
        <button
          onClick={() => navigate('/admin/students')}
          style={{ background: 'none', border: '1px solid var(--sa-border)', borderRadius: 8, padding: '8px 16px', cursor: 'pointer', color: 'var(--sa-fg)', fontSize: 14 }}
        >
          ← الرجوع إلى الطلاب
        </button>
      </div>

      <div className="shell-body">
        {/* Student info card */}
        <div style={{
          background: 'var(--sa-surface)',
          border: '1px solid var(--sa-border)',
          borderRadius: 12,
          padding: '20px 24px',
          marginBottom: 24,
          display: 'flex',
          gap: 32,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--sa-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 22, fontWeight: 700, flexShrink: 0 }}>
            {schedule.fullName.charAt(0)}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{schedule.fullName}</div>
            <div style={{ color: 'var(--sa-fg-2)', fontSize: 13, marginTop: 2 }}>{schedule.email}</div>
          </div>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <InfoItem label="الرقم الجامعي" value={schedule.universityNumber} mono />
            {schedule.college && <InfoItem label="الكلية" value={schedule.college} />}
            {schedule.department && <InfoItem label="القسم" value={schedule.department} />}
            {schedule.level && <InfoItem label="السنة الدراسية" value={`سنة ${schedule.level}`} />}
            <InfoItem label="عدد المواد" value={String(schedule.groups.length)} />
          </div>
        </div>

        {/* Weekly timetable grid */}
        {schedule.groups.some((g) => g.schedules.length > 0) ? (
          <div style={{ overflowX: 'auto' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: `80px repeat(${DAYS.length}, 1fr)`,
              gap: 2,
              minWidth: 680,
            }}>
              {/* Header row */}
              <div />
              {DAYS.map((d) => (
                <div key={d} style={{
                  background: 'var(--sa-accent)',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: 14,
                  textAlign: 'center',
                  padding: '10px 4px',
                  borderRadius: 8,
                }}>
                  {ar.days[d]}
                </div>
              ))}

              {/* Time axis + cells */}
              {Array.from({ length: Math.ceil(totalMins / 30) + 1 }, (_, i) => {
                const minuteOffset = i * 30;
                const absMin = minMin + minuteOffset;
                if (absMin > maxMin) return null;
                const h = Math.floor(absMin / 60);
                const m = absMin % 60;
                const label = `${h}:${String(m).padStart(2, '0')}`;
                return (
                  <>
                    <div key={`time-${i}`} style={{
                      color: 'var(--sa-fg-2)',
                      fontSize: 11,
                      textAlign: 'center',
                      paddingTop: 6,
                      borderTop: '1px solid var(--sa-border)',
                    }}>
                      {label}
                    </div>
                    {DAYS.map((d) => (
                      <div key={`cell-${d}-${i}`} style={{
                        borderTop: '1px solid var(--sa-border)',
                        minHeight: 30,
                        position: 'relative',
                        background: 'var(--sa-surface)',
                      }} />
                    ))}
                  </>
                );
              })}
            </div>

            {/* Overlay cards — absolute positioned per day column */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: `80px repeat(${DAYS.length}, 1fr)`,
              gap: 2,
              minWidth: 680,
              marginTop: -(Math.ceil(totalMins / 30) + 2) * 31,
              pointerEvents: 'none',
            }}>
              <div />
              {DAYS.map((d) => {
                const slots = (daySlots.get(d) ?? []).sort((a, b) => a.startTime.localeCompare(b.startTime));
                const rowHeight = Math.ceil(totalMins / 30) * 31;
                return (
                  <div key={d} style={{ position: 'relative', height: rowHeight + 31 }}>
                    {slots.map((slot, si) => {
                      const top = ((timeToMinutes(slot.startTime) - minMin) / 30) * 31 + 31;
                      const height = ((timeToMinutes(slot.endTime) - timeToMinutes(slot.startTime)) / 30) * 31 - 4;
                      const colorKey = slot.group.course?.id ?? slot.group.id;
                      const color = courseColorMap.get(colorKey) ?? COURSE_COLORS[0]!;
                      return (
                        <div key={si} style={{
                          position: 'absolute',
                          top,
                          left: 2,
                          right: 2,
                          height: Math.max(height, 40),
                          background: color.bg,
                          border: `1.5px solid ${color.border}`,
                          borderRadius: 8,
                          padding: '6px 8px',
                          overflow: 'hidden',
                          pointerEvents: 'auto',
                          cursor: 'default',
                        }}>
                          <div style={{ fontWeight: 700, fontSize: 12, color: color.text, lineHeight: 1.3 }}>
                            {slot.group.course?.name ?? slot.group.name}
                          </div>
                          {slot.group.course && (
                            <div style={{ fontSize: 10, color: color.text, opacity: 0.8 }}>{slot.group.course.code}</div>
                          )}
                          <div style={{ fontSize: 10, color: color.text, opacity: 0.75, marginTop: 2 }}>
                            {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                          </div>
                          <div style={{ fontSize: 10, color: color.text, opacity: 0.7 }}>
                            {slot.group.teacher.fullName}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--sa-fg-2)', padding: 40 }}>
            لا توجد حصص مجدولة لهذا الطالب.
          </div>
        )}

        {/* Enrolled courses list */}
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: '32px 0 12px' }}>المواد المسجّل بها</h2>
        {schedule.groups.length === 0 ? (
          <div style={{ color: 'var(--sa-fg-2)' }}>لا توجد مجموعات مسجّلة.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {schedule.groups.map((g) => {
              const colorKey = g.course?.id ?? g.id;
              const color = courseColorMap.get(colorKey) ?? COURSE_COLORS[0]!;
              return (
                <div key={g.id} style={{
                  display: 'flex',
                  gap: 16,
                  alignItems: 'flex-start',
                  background: 'var(--sa-surface)',
                  border: `1px solid ${color.border}`,
                  borderRadius: 10,
                  padding: '14px 16px',
                }}>
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: color.border, marginTop: 4, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>
                        {g.course?.name ?? g.name}
                      </span>
                      {g.course && <span className="td-muted" style={{ fontSize: 12 }}>{g.course.code}</span>}
                      {g.groupType && (
                        <Pill tone="neutral">
                          {ar.groups.types[g.groupType]}
                        </Pill>
                      )}
                      {g.course?.semester && (
                        <Pill tone="neutral">{semesterLabels[g.course.semester] ?? g.course.semester}</Pill>
                      )}
                      {g.course?.creditHours && (
                        <Pill tone="neutral">{g.course.creditHours} ساعات</Pill>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--sa-fg-2)' }}>
                      المدرّس: <strong>{g.teacher.fullName}</strong>
                      {g.course?.department && <> · {g.course.department}</>}
                      {g.course?.college && <> · {g.course.college}</>}
                    </div>
                    {g.schedules.length > 0 && (
                      <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {g.schedules.map((s) => (
                          <span key={s.id} style={{
                            background: color.bg,
                            border: `1px solid ${color.border}`,
                            borderRadius: 6,
                            padding: '2px 8px',
                            fontSize: 11,
                            color: color.text,
                            fontWeight: 600,
                          }}>
                            {ar.days[s.dayOfWeek as keyof typeof ar.days]} · {formatTime(s.startTime)} – {formatTime(s.endTime)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function InfoItem({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--sa-fg-2)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontWeight: 600, fontSize: 14, fontFamily: mono ? 'monospace' : undefined }}>{value}</div>
    </div>
  );
}
