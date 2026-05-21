import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks.js';
import { authActions } from '../store/authSlice.js';
import { updateProfile, getProfileSummary, type ProfileSummary } from '../lib/api/auth.js';
import { useToast } from '../hooks/useToast.js';
import { useTheme as useAppTheme } from '../hooks/useTheme.js';
import * as Icons from '../components/Icons.js';
import PasswordTextField from '../components/PasswordTextField.js';
import { Btn, Pill, StatCard, Spinner } from '../components/ui.js';
import i18n, { getLocale, setLocale } from '../lib/ar.js';
import { formatDateTime } from '../lib/formatDate.js';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import MuiAvatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import CircularProgress from '@mui/material/CircularProgress';
import { alpha, useTheme } from '@mui/material/styles';

const THEME_CYCLE = ['light', 'dark', 'system'] as const;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function formatWhen(iso: string | null): string {
  if (!iso) return i18n.profile.never;
  return formatDateTime(iso, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function actionLabel(action: string): string {
  const labels = i18n.profile.actionLabels as Record<string, string>;
  return labels[action] ?? action.replace(/\./g, ' · ');
}

function SectionHeader({
  icon,
  title,
  subtitle,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  color: 'primary' | 'secondary' | 'default';
}) {
  const palette =
    color === 'primary' ? 'primary' : color === 'secondary' ? 'secondary' : 'text';
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', mb: 2 }}>
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: (t) =>
            color === 'default'
              ? t.palette.action.hover
              : alpha(t.palette[palette as 'primary' | 'secondary'].main, 0.12),
          color: color === 'default' ? 'text.secondary' : `${palette}.main`,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

export default function ProfilePage() {
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const base = location.pathname.startsWith('/admin') ? '/admin' : '/teacher';
  const user = useAppSelector((s) => s.auth.user);
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const dispatch = useAppDispatch();
  const toast = useToast();
  const { mode, change: changeTheme } = useAppTheme();
  const p = i18n.profile;

  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [savingInfo, setSavingInfo] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const loadSummary = () => {
    setSummaryLoading(true);
    getProfileSummary()
      .then(setSummary)
      .catch(() => setSummary(null))
      .finally(() => setSummaryLoading(false));
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (!user || !accessToken) return null;

  const roleLabel = i18n.users.roles[user.role as keyof typeof i18n.users.roles] ?? user.role;
  const heroGradient = `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 55%, ${alpha(theme.palette.secondary.main, 0.85)} 100%)`;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const statItems =
    user.role === 'TEACHER'
      ? [
          { label: p.statsGroups, value: summary?.stats.groups ?? 0 },
          { label: p.statsSessions, value: summary?.stats.sessions ?? 0 },
          { label: p.statsActiveSessions, value: summary?.stats.activeSessions ?? 0 },
          { label: p.statsStudents, value: summary?.stats.studentsEnrolled ?? 0 },
        ]
      : user.role === 'ADMIN'
        ? [
            { label: p.statsTotalStudents, value: summary?.stats.totalStudents ?? 0 },
            { label: p.statsTotalGroups, value: summary?.stats.totalGroups ?? 0 },
            { label: p.statsSessionsToday, value: summary?.stats.sessionsToday ?? 0 },
            { label: p.statsActiveSessions, value: summary?.stats.activeSessions ?? 0 },
          ]
        : [];

  const saveInfo = async () => {
    setSavingInfo(true);
    try {
      const updated = await updateProfile({ fullName, email });
      dispatch(authActions.authed({ user: updated, accessToken }));
      toast(i18n.profileUpdated, 'success');
      loadSummary();
    } catch (e) {
      toast(e instanceof Error ? e.message : i18n.updateFailed, 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const savePw = async () => {
    setPwErr(null);
    if (newPassword !== confirmPassword) {
      setPwErr(i18n.passwordsDoNotMatch);
      return;
    }
    setSavingPw(true);
    try {
      await updateProfile({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast(i18n.passwordChanged, 'success');
      loadSummary();
    } catch (e) {
      setPwErr(e instanceof Error ? e.message : i18n.passwordChangeFailed);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="overline" color="text.secondary">
          {i18n.account}
        </Typography>
        <Typography variant="h1">{p.title}</Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Left column */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
              <Box sx={{ background: heroGradient, px: 2.5, pt: 3, pb: 3.5, color: '#fff', textAlign: 'center' }}>
                <MuiAvatar
                  sx={{
                    width: 80,
                    height: 80,
                    mx: 'auto',
                    mb: 1.5,
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    bgcolor: alpha('#fff', 0.2),
                    border: '3px solid rgba(255,255,255,0.35)',
                  }}
                >
                  {initials(user.fullName)}
                </MuiAvatar>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {user.fullName}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                  {user.email}
                </Typography>
                <Chip
                  label={roleLabel}
                  size="small"
                  sx={{
                    mt: 1.25,
                    bgcolor: alpha('#fff', 0.2),
                    color: '#fff',
                    fontWeight: 700,
                  }}
                />
              </Box>
              <Stack spacing={1.5} sx={{ p: 2 }}>
                <DetailRow label={p.userId} value={`···${user.id.slice(-8)}`} mono />
                <DetailRow label={p.roleLabel} value={user.role} />
              </Stack>
            </Paper>

            <Paper variant="outlined" sx={{ borderRadius: 3, p: 2 }}>
              <SectionHeader
                icon={<Icons.Clock sx={{ fontSize: 20 }} />}
                title={p.accountDetails}
                color="default"
              />
              {summaryLoading ? (
                <Box sx={{ py: 2, textAlign: 'center' }}>
                  <Spinner />
                </Box>
              ) : (
                <Stack spacing={1.25}>
                  <DetailRow label={p.memberSince} value={formatWhen(summary?.account.createdAt ?? null)} />
                  <DetailRow label={p.lastLogin} value={formatWhen(summary?.account.lastLoginAt ?? null)} />
                  <DetailRow
                    label={p.passwordChanged}
                    value={formatWhen(summary?.account.passwordChangedAt ?? null)}
                  />
                </Stack>
              )}
            </Paper>

            {statItems.length > 0 && (
              <Paper variant="outlined" sx={{ borderRadius: 3, p: 2 }}>
                <SectionHeader
                  icon={<Icons.Activity sx={{ fontSize: 20 }} />}
                  title={p.overview}
                  color="primary"
                />
                <Grid container spacing={1.5}>
                  {statItems.map((s) => (
                    <Grid key={s.label} size={6}>
                      <StatCard label={s.label} value={String(s.value)} />
                    </Grid>
                  ))}
                </Grid>
              </Paper>
            )}
          </Stack>
        </Grid>

        {/* Right column */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
              <SectionHeader
                icon={<Icons.Settings sx={{ fontSize: 20 }} />}
                title={p.preferences}
                color="default"
              />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                    {p.language}
                  </Typography>
                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    fullWidth
                    value={getLocale()}
                    onChange={(_, v) => v && setLocale(v)}
                  >
                    <ToggleButton value="ar">العربية</ToggleButton>
                    <ToggleButton value="en">English</ToggleButton>
                  </ToggleButtonGroup>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                    {p.appearance}
                  </Typography>
                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    fullWidth
                    value={mode}
                    onChange={(_, v) => v && changeTheme(v as (typeof THEME_CYCLE)[number])}
                  >
                    <ToggleButton value="light">
                      <Icons.Sun sx={{ fontSize: 16, mr: 0.5 }} />
                      {i18n.light}
                    </ToggleButton>
                    <ToggleButton value="dark">
                      <Icons.Moon sx={{ fontSize: 16, mr: 0.5 }} />
                      {i18n.dark}
                    </ToggleButton>
                    <ToggleButton value="system">
                      <Icons.Monitor sx={{ fontSize: 16, mr: 0.5 }} />
                      {i18n.system}
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Grid>
              </Grid>
            </Paper>

            <Paper variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
              <SectionHeader icon={<Icons.User sx={{ fontSize: 20 }} />} title={i18n.personalInformation} subtitle={p.editHint} color="primary" />
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label={p.fullName} value={fullName} onChange={(e) => setFullName(e.target.value)} fullWidth size="small" />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label={i18n.emailAddress} type="email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth size="small" />
                </Grid>
              </Grid>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Btn variant="primary" onClick={saveInfo} disabled={savingInfo || !fullName.trim() || !email.trim()}>
                  {savingInfo ? <CircularProgress size={18} color="inherit" sx={{ mr: 1 }} /> : null}
                  {savingInfo ? i18n.savingDots : i18n.saveChanges}
                </Btn>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
              <SectionHeader icon={<Icons.Lock sx={{ fontSize: 20 }} />} title={p.security} subtitle={p.securityHint} color="secondary" />
              <Stack spacing={2}>
                <PasswordTextField label={p.currentPass} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} fullWidth size="small" autoComplete="current-password" />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <PasswordTextField label={p.newPass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} fullWidth size="small" error={passwordsMismatch} autoComplete="new-password" />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <PasswordTextField label={i18n.confirmPassword} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} fullWidth size="small" error={passwordsMismatch} helperText={passwordsMismatch ? i18n.passwordsDoNotMatch : undefined} autoComplete="new-password" />
                  </Grid>
                </Grid>
              </Stack>
              {pwErr && <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>{pwErr}</Alert>}
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                <Btn variant="primary" onClick={savePw} disabled={savingPw || !currentPassword || !newPassword || !confirmPassword || passwordsMismatch}>
                  {savingPw ? <CircularProgress size={18} color="inherit" sx={{ mr: 1 }} /> : null}
                  {savingPw ? i18n.updatingDots : p.changePass}
                </Btn>
              </Box>
            </Paper>

            {user.role === 'TEACHER' && (
              <Paper variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
                <SectionHeader icon={<Icons.Clock sx={{ fontSize: 20 }} />} title={p.recentSessions} color="primary" />
                {summaryLoading ? (
                  <Spinner />
                ) : (summary?.recentSessions.length ?? 0) === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    {p.noSessions}
                  </Typography>
                ) : (
                  <List dense disablePadding>
                    {summary!.recentSessions.map((s) => (
                      <ListItem
                        key={s.id}
                        disableGutters
                        sx={{ px: 0, cursor: 'pointer', borderRadius: 1 }}
                        onClick={() => navigate(`${base}/sessions/${s.id}`)}
                      >
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <Pill tone={s.state === 'ACTIVE' ? 'present' : s.state === 'ENDED' ? 'neutral' : 'flagged'}>
                            {s.state}
                          </Pill>
                        </ListItemIcon>
                        <ListItemText
                          primary={s.groupName}
                          secondary={`${s.classroomName} · ${formatWhen(s.startAt)}`}
                          slotProps={{ primary: { sx: { fontWeight: 600, fontSize: '0.875rem' } } }}
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
                <Btn variant="secondary" sx={{ mt: 1.5 }} onClick={() => navigate(`${base}/sessions`)}>
                  {i18n.dashboard.recentSessions}
                </Btn>
              </Paper>
            )}

            <Paper variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 } }}>
              <SectionHeader icon={<Icons.FileText sx={{ fontSize: 20 }} />} title={p.activity} color="default" />
              {summaryLoading ? (
                <Spinner />
              ) : (summary?.recentActivity.length ?? 0) === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  {p.noActivity}
                </Typography>
              ) : (
                <List dense disablePadding>
                  {summary!.recentActivity.map((a) => (
                    <ListItem key={a.id} disableGutters sx={{ px: 0 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary={actionLabel(a.action)}
                        secondary={formatWhen(a.createdAt)}
                        slotProps={{ primary: { sx: { fontSize: '0.85rem', fontWeight: 600 } } }}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
              {user.role === 'ADMIN' && (
                <Btn variant="secondary" sx={{ mt: 1.5 }} onClick={() => navigate('/admin/audit')}>
                  {i18n.nav.audit}
                </Btn>
              )}
            </Paper>

            <Paper variant="outlined" sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 }, bgcolor: alpha(theme.palette.primary.main, 0.02) }}>
              <SectionHeader icon={<Icons.Shield sx={{ fontSize: 20 }} />} title={p.futureTitle} color="primary" />
              <Grid container spacing={1.5}>
                {[
                  { title: p.future2fa, desc: p.future2faDesc, icon: Icons.Shield },
                  { title: p.futureNotify, desc: p.futureNotifyDesc, icon: Icons.User },
                  { title: p.futureSessions, desc: p.futureSessionsDesc, icon: Icons.Monitor },
                ].map((item) => (
                  <Grid key={item.title} size={{ xs: 12, sm: 4 }}>
                    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, height: '100%', opacity: 0.85 }}>
                      <Stack spacing={0.75}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <item.icon sx={{ fontSize: 18, color: 'text.secondary' }} />
                          <Typography variant="caption" sx={{ fontWeight: 700 }}>
                            {item.title}
                          </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {item.desc}
                        </Typography>
                        <Chip label={p.comingSoon} size="small" sx={{ alignSelf: 'flex-start', height: 20, fontSize: 10 }} />
                      </Stack>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontWeight: 600,
          mt: 0.25,
          ...(mono ? { fontFamily: "'IBM Plex Mono', monospace", fontSize: '0.8rem' } : {}),
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}
