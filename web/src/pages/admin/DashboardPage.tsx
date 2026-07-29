import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Alert from '@mui/material/Alert';
import { StatCard, Pill } from '../../components/ui.js';
import AttendanceTrendChart, { type TrendPoint } from '../../components/AttendanceTrendChart.js';
import * as Icons from '../../components/Icons.js';
import {
  getOverview,
  getAttendanceTrend,
  listAudit,
  type OverviewStats,
  type AuditEntry,
} from '../../lib/api/stats.js';
import ar from '../../lib/ar.js';
import { formatDateTime } from '../../lib/formatDate.js';

function actionColor(action: string): string {
  if (action.startsWith('auth.login.fail') || action.includes('reject')) return 'error.main';
  if (action.startsWith('attendance')) return 'success.main';
  if (action.startsWith('admin.users')) return 'primary.main';
  if (action.startsWith('admin.students')) return 'secondary.main';
  if (action.startsWith('session')) return 'warning.main';
  return 'text.disabled';
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const STAT_ICONS = [
    { label: ar.dashboard.totalStudents,  icon: Icons.GraduationCap, key: 'totalStudents' as const,    iconBg: 'secondary.light', iconColor: 'secondary.dark' },
    { label: ar.dashboard.totalTeachers,  icon: Icons.Users,         key: 'totalTeachers' as const,    iconBg: 'primary.light',   iconColor: 'primary.dark' },
    { label: ar.nav.classrooms,           icon: Icons.Building,      key: 'totalClassrooms' as const,  iconBg: 'warning.light',   iconColor: 'warning.dark' },
    { label: ar.dashboard.totalGroups,    icon: Icons.Layers,        key: 'totalGroups' as const,      iconBg: 'success.light',   iconColor: 'success.dark' },
    { label: 'جلسات اليوم',               icon: Icons.Activity,      key: 'sessionsToday' as const,    iconBg: 'secondary.light', iconColor: 'secondary.dark' },
    { label: 'متوسط الحضور',              icon: Icons.TrendingUp,    key: 'avgAttendancePct' as const, iconBg: 'success.light',   iconColor: 'success.dark' },
  ];

  useEffect(() => {
    let cancelled = false;
    Promise.all([getOverview(), getAttendanceTrend(14), listAudit(10)])
      .then(([o, t, a]) => {
        if (cancelled) return;
        setOverview(o);
        setTrend(t);
        setAudit(a);
      })
      .catch((e) => !cancelled && setErr(e instanceof Error ? e.message : 'Load failed'));
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">نظرة عامة</Typography>
          <Typography variant="h1">{ar.dashboard.title}</Typography>
        </Box>
        {overview && overview.activeSessions > 0 && (
          <Pill tone="live">
            <Icons.Radio sx={{ fontSize: 11, ml: 0.5 }} />
            {overview.activeSessions} جلسة مباشرة
          </Pill>
        )}
      </Box>

      <Box>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

        <Grid container spacing={2} sx={{ mb: 3 }}>
          {STAT_ICONS.map(({ label, icon: Icon, key, iconBg, iconColor }) => {
            const raw = overview?.[key] ?? null;
            const value = key === 'avgAttendancePct' && raw !== null ? `${raw}%` : raw ?? '—';
            const tone = key === 'avgAttendancePct'
              ? (raw !== null && (raw as number) >= 80 ? 'up' : 'down')
              : undefined;
            return (
              <Grid key={label} size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
                <StatCard
                  label={label}
                  value={value}
                  delta={tone ? (tone === 'up' ? '↑ جيد' : '↓ يحتاج متابعة') : undefined}
                  tone={tone}
                  icon={<Icon sx={{ fontSize: 15 }} />}
                  iconBg={iconBg}
                  iconColor={iconColor}
                />
              </Grid>
            );
          })}
        </Grid>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Box sx={{ width: 28, height: 28, borderRadius: 1, bgcolor: 'secondary.light', color: 'secondary.dark', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icons.BarChart sx={{ fontSize: 14 }} />
                  </Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>الحضور — آخر 14 يوماً</Typography>
                </Box>
                <AttendanceTrendChart data={trend} />
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Box sx={{ width: 28, height: 28, borderRadius: 1, bgcolor: 'action.hover', color: 'text.secondary', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icons.Activity sx={{ fontSize: 14 }} />
                  </Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>النشاط الأخير</Typography>
                </Box>
                {audit.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Icons.FileText sx={{ fontSize: 32, color: 'text.disabled', mb: 1 }} />
                    <Typography color="text.secondary">لا يوجد نشاط حتى الآن</Typography>
                  </Box>
                ) : (
                  <List disablePadding>
                    {audit.map((a) => (
                      <ListItem key={a.id} sx={{ px: 0, gap: 1.5, alignItems: 'flex-start' }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: actionColor(a.action), mt: 0.8, flexShrink: 0 }} />
                        <ListItemText
                          primary={
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {a.action.replace(/\./g, ' › ')}
                            </Typography>
                          }
                          secondary={
                            <Typography variant="caption" color="text.secondary">
                              {a.resource ? `${a.resource} · ` : ''}{formatDateTime(a.createdAt)}
                            </Typography>
                          }
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </>
  );
}
