import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Grid from '@mui/material/Grid';
import { listClassrooms, listMyGroups } from '../../lib/api/teacher.js';
import { createSession } from '../../lib/api/sessions.js';
import { ApiError } from '../../lib/api/client.js';
import type { Classroom, TeacherGroup } from '../../lib/api/types.js';
import { Btn, Spinner } from '../ui.js';
import ar from '../../lib/ar.js';

const NAVY = '#1B3F7A';

interface NewSessionFormProps {
  initialGroupId?: string;
  onCreated?: () => void;
}

export default function NewSessionForm({ initialGroupId, onCreated }: NewSessionFormProps) {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [rooms, setRooms] = useState<Classroom[]>([]);
  const [groupId, setGroupId] = useState(initialGroupId ?? '');
  const [classroomId, setClassroomId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listMyGroups(), listClassrooms()])
      .then(([g, r]) => {
        setGroups(g);
        setRooms(r);
        setGroupId((prev) => prev || initialGroupId || g[0]?.id || '');
        if (r[0]) setClassroomId(r[0].id);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : ar.loadFailed))
      .finally(() => setLoading(false));
  }, [initialGroupId]);

  useEffect(() => {
    if (initialGroupId) setGroupId(initialGroupId);
  }, [initialGroupId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const s = await createSession({ groupId, classroomId });
      onCreated?.();
      navigate(`/teacher/sessions/${s.id}/live`, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'فشل إنشاء الجلسة');
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderRadius: 2 }}>
        <Box sx={{ textAlign: 'center', py: 2 }}><Spinner /></Box>
      </Paper>
    );
  }

  if (!groups.length) {
    return (
      <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderRadius: 2 }}>
        <Typography variant="body2" color="text.secondary">
          لا توجد مجموعات مسندة إليك. اطلب من المدير إسناد مجموعة أولاً.
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mb: 2.5, borderRadius: 2 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY, mb: 1.5 }}>
        {ar.createSession}
      </Typography>
      <Box component="form" onSubmit={submit}>
        <Grid container spacing={1.5} sx={{ alignItems: 'flex-end' }}>
          <Grid size={{ xs: 12, sm: 5 }}>
            <TextField
              select
              size="small"
              label={ar.groups.title}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              required
              fullWidth
            >
              {groups.map((g) => (
                <MenuItem key={g.id} value={g.id}>
                  {g.name} · {g._count.students} طالب
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 5 }}>
            <TextField
              select
              size="small"
              label={ar.classrooms.title}
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              required
              fullWidth
            >
              {rooms.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.name} · السعة {r.capacity}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 2 }}>
            <Btn
              type="submit"
              variant="primary"
              full
              disabled={busy}
              sx={{ color: '#FEFEFE', bgcolor: NAVY, '&:hover': { bgcolor: '#122B56' } }}
            >
              {busy ? 'جارٍ…' : ar.teacherHome.newSession}
            </Btn>
          </Grid>
        </Grid>
        {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
      </Box>
    </Paper>
  );
}
