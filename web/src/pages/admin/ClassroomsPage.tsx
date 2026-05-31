import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Grid from '@mui/material/Grid';
import DataTable, { type Column } from '../../components/DataTable.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listClassrooms,
  createClassroom,
  updateClassroom,
  deleteClassroom,
} from '../../lib/api/admin.js';
import type { Classroom, ClassroomStatus } from '../../lib/api/types.js';
import ar from '../../lib/ar.js';

const STATUS_TONE: Record<ClassroomStatus, 'success' | 'default' | 'warning'> = {
  ACTIVE: 'success',
  INACTIVE: 'default',
  MAINTENANCE: 'warning',
};

export default function ClassroomsPage() {
  const [data, setData] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Classroom | null>(null);
  const toast = useToast();

  const load = () => {
    setLoading(true);
    listClassrooms()
      .then(setData)
      .catch((e) => toast(e instanceof Error ? e.message : ar.loadFailed, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const columns: Column<Classroom>[] = [
    {
      key: 'name',
      header: `${ar.classrooms.name} / ${ar.classrooms.code}`,
      render: (c) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.name}</Typography>
          {c.code && <Typography variant="caption" sx={{ fontFamily: 'var(--sa-font-mono)', color: 'text.secondary' }}>{c.code}</Typography>}
        </Box>
      ),
    },
    {
      key: 'building',
      header: ar.classrooms.building,
      render: (c) => c.building ?? <Typography variant="body2" sx={{ color: 'text.disabled' }}>—</Typography>,
    },
    { key: 'cap', header: ar.classrooms.capacity, width: '90px', render: (c) => c.capacity },
    {
      key: 'status',
      header: ar.classrooms.status,
      width: '120px',
      render: (c) => (
        <Chip size="small" color={STATUS_TONE[c.status ?? 'ACTIVE']} label={ar.classrooms.statuses[c.status ?? 'ACTIVE']} />
      ),
    },
    {
      key: 'geo',
      header: ar.geofence,
      width: '100px',
      render: (c) => typeof c.radiusMeters === 'number' && typeof c.latitude === 'number'
        ? <Chip size="small" color="success" label={`${c.radiusMeters} m`} />
        : <Chip size="small" label="معطل" />,
    },
    {
      key: 'coords',
      header: ar.coordinates,
      render: (c) => (typeof c.latitude === 'number' && typeof c.longitude === 'number')
        ? <Typography variant="caption" sx={{ fontFamily: 'var(--sa-font-mono)' }}>{c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}</Typography>
        : <Typography variant="body2" sx={{ color: 'text.disabled' }}>—</Typography>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setEditing(c)}>{ar.edit}</Button>
          <Button
            size="small"
            color="error"
            onClick={async () => {
              if (!confirm(ar.classrooms.deleteConfirm(c.name))) return;
              try {
                await deleteClassroom(c.id);
                toast(ar.classroomDeleted, 'success');
                load();
              } catch (e) {
                toast(e instanceof Error ? e.message : ar.deleteFailed, 'error');
              }
            }}
          >{ar.delete}</Button>
        </Box>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>{ar.classrooms.title}</Typography>
        </Box>
        <Button variant="contained" onClick={() => setCreating(true)}>{ar.classrooms.newRoom}</Button>
      </Box>
      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <DataTable columns={columns} rows={data} rowKey={(c) => c.id} loading={loading} emptyMessage={ar.noClassrooms} />
      </Box>
      {creating && (
        <ClassroomFormModal
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); toast(ar.classroomCreated, 'success'); load(); }}
        />
      )}
      {editing && (
        <ClassroomFormModal
          classroom={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast(ar.classroomUpdated, 'success'); load(); }}
        />
      )}
    </>
  );
}

function ClassroomFormModal({
  classroom,
  onClose,
  onSaved,
}: {
  classroom?: Classroom;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(classroom?.name ?? '');
  const [code, setCode] = useState(classroom?.code ?? '');
  const [building, setBuilding] = useState(classroom?.building ?? '');
  const [capacity, setCapacity] = useState(String(classroom?.capacity ?? 30));
  const [status, setStatus] = useState<ClassroomStatus>(classroom?.status ?? 'ACTIVE');
  const [geoEnabled, setGeoEnabled] = useState(
    typeof classroom?.latitude === 'number' && typeof classroom?.radiusMeters === 'number',
  );
  const [lat, setLat] = useState(classroom?.latitude != null ? String(classroom.latitude) : '');
  const [lon, setLon] = useState(classroom?.longitude != null ? String(classroom.longitude) : '');
  const [radius, setRadius] = useState(classroom?.radiusMeters != null ? String(classroom.radiusMeters) : '30');
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    setErr(null);
    try {
      const payload = {
        name,
        code: code || null,
        building: building || null,
        capacity: Number(capacity),
        status,
        latitude: geoEnabled ? Number(lat) : null,
        longitude: geoEnabled ? Number(lon) : null,
        radiusMeters: geoEnabled ? Number(radius) : null,
      };
      if (classroom) await updateClassroom(classroom.id, payload);
      else await createClassroom(payload);
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : ar.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{classroom ? ar.editClassroom : ar.newClassroom}</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField sx={{ flex: 1 }} label={ar.classrooms.name} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: Lab 204" size="small" />
            <TextField sx={{ flex: 1 }} label={ar.classrooms.code} value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: CS-204" size="small" />
          </Box>
          <TextField fullWidth label={ar.classrooms.building} value={building} onChange={(e) => setBuilding(e.target.value)} placeholder="مثال: مبنى علوم الحاسب" size="small" />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField sx={{ flex: 1 }} type="number" label={ar.classrooms.capacity} value={capacity} onChange={(e) => setCapacity(e.target.value)} size="small" />
            <FormControl sx={{ flex: 1 }} size="small">
              <InputLabel>{ar.classrooms.status}</InputLabel>
              <Select value={status} label={ar.classrooms.status} onChange={(e) => setStatus(e.target.value as ClassroomStatus)}>
                <MenuItem value="ACTIVE">{ar.classrooms.statuses.ACTIVE}</MenuItem>
                <MenuItem value="INACTIVE">{ar.classrooms.statuses.INACTIVE}</MenuItem>
                <MenuItem value="MAINTENANCE">{ar.classrooms.statuses.MAINTENANCE}</MenuItem>
              </Select>
            </FormControl>
          </Box>
          <FormControlLabel
            control={<Checkbox checked={geoEnabled} onChange={(e) => setGeoEnabled(e.target.checked)} />}
            label="تفعيل الموقع الجغرافي (وسم التسجيلات خارج النطاق)"
          />
          {geoEnabled && (
            <>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField sx={{ flex: 1 }} label={ar.classrooms.latitude} value={lat} onChange={(e) => setLat(e.target.value)} placeholder="33.5138" size="small" />
                <TextField sx={{ flex: 1 }} label={ar.classrooms.longitude} value={lon} onChange={(e) => setLon(e.target.value)} placeholder="36.2765" size="small" />
              </Box>
              <TextField fullWidth type="number" label={ar.classrooms.radius} value={radius} onChange={(e) => setRadius(e.target.value)} size="small" />
              <GeoPreview lat={lat} lon={lon} />
            </>
          )}
        </Box>
        {err && <Typography color="error" variant="body2" sx={{ mt: 2 }}>{err}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">{ar.cancel}</Button>
        <Button onClick={submit} variant="contained" disabled={saving}>{saving ? ar.saving : ar.save}</Button>
      </DialogActions>
    </Dialog>
  );
}

function GeoPreview({ lat, lon }: { lat: string; lon: string }) {
  const la = Number(lat);
  const lo = Number(lon);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
  return (
    <Box sx={{
      position: 'relative',
      height: 120,
      background: 'linear-gradient(135deg, #e0f2fe, #dbeafe)',
      borderRadius: 1,
      border: '1px solid',
      borderColor: 'divider',
      overflow: 'hidden',
      mb: 1,
    }}>
      <Box sx={{
        position: 'absolute', top: '50%', left: '50%',
        width: 12, height: 12, borderRadius: '50%',
        background: 'var(--sa-accent)', transform: 'translate(-50%,-50%)',
        boxShadow: '0 0 0 10px rgba(14,165,160,.25)',
      }} />
      <Box sx={{
        position: 'absolute', bottom: 6, left: 8,
        fontSize: 11, color: 'text.secondary', fontFamily: 'var(--sa-font-mono)',
      }}>
        {la.toFixed(4)}, {lo.toFixed(4)}
      </Box>
    </Box>
  );
}

