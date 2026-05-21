import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import DataTable, { type Column } from '../../components/DataTable.js';
import EditFormModal from '../../components/EditFormModal.js';
import { Btn, Pill } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listClassrooms,
  createClassroom,
  updateClassroom,
  deleteClassroom,
} from '../../lib/api/admin.js';
import type { Classroom, ClassroomStatus } from '../../lib/api/types.js';
import ar from '../../lib/ar.js';
import { appConfirm } from '../../lib/appDialog.js';
import ClassroomMapPicker, {
  DEFAULT_CLASSROOM_LAT,
  DEFAULT_CLASSROOM_LNG,
} from '../../components/ClassroomMapPicker.js';

const STATUS_TONE: Record<ClassroomStatus, 'present' | 'absent' | 'flagged'> = {
  ACTIVE: 'present',
  INACTIVE: 'absent',
  MAINTENANCE: 'flagged',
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
          {c.code && <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "'IBM Plex Mono', monospace" }}>{c.code}</Typography>}
        </Box>
      ),
    },
    {
      key: 'building',
      header: ar.classrooms.building,
      render: (c) => c.building ?? <Typography color="text.disabled">—</Typography>,
    },
    { key: 'cap', header: ar.classrooms.capacity, width: '90px', render: (c) => c.capacity },
    {
      key: 'status',
      header: ar.classrooms.status,
      width: '120px',
      render: (c) => (
        <Pill tone={STATUS_TONE[c.status ?? 'ACTIVE']}>
          {ar.classrooms.statuses[c.status ?? 'ACTIVE']}
        </Pill>
      ),
    },
    {
      key: 'geo',
      header: ar.geofence,
      width: '100px',
      render: (c) => typeof c.radiusMeters === 'number' && typeof c.latitude === 'number'
        ? <Pill tone="present">{c.radiusMeters} m</Pill>
        : <Pill tone="neutral">معطل</Pill>,
    },
    {
      key: 'coords',
      header: ar.coordinates,
      render: (c) => (typeof c.latitude === 'number' && typeof c.longitude === 'number')
        ? <Typography variant="body2" sx={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11 }}>{c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}</Typography>
        : <Typography color="text.disabled">—</Typography>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setEditing(c)}>{ar.edit}</Button>
          <Button
            size="small"
            color="error"
            onClick={async () => {
              if (!(await appConfirm(ar.classrooms.deleteConfirm(c.name)))) return;
              try {
                await deleteClassroom(c.id);
                toast(ar.classroomDeleted, 'success');
                load();
              } catch (e) {
                toast(e instanceof Error ? e.message : ar.deleteFailed, 'error');
              }
            }}
          >{ar.delete}</Button>
        </Stack>
      ),
    },
  ];

  return (
    <>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">{ar.management}</Typography>
          <Typography variant="h1">{ar.classrooms.title}</Typography>
        </Box>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.classrooms.newRoom}</Btn>
      </Box>
      <Box>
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

  const setLocation = (newLat: string, newLon: string) => {
    setLat(newLat);
    setLon(newLon);
  };

  const handleGeoToggle = (enabled: boolean) => {
    setGeoEnabled(enabled);
    if (enabled && (!lat.trim() || !lon.trim())) {
      setLat(String(DEFAULT_CLASSROOM_LAT));
      setLon(String(DEFAULT_CLASSROOM_LNG));
    }
  };

  const submit = async () => {
    setSaving(true);
    setErr(null);
    if (geoEnabled) {
      const la = Number(lat);
      const lo = Number(lon);
      if (!Number.isFinite(la) || !Number.isFinite(lo)) {
        setErr(ar.classrooms.pickLocation);
        setSaving(false);
        return;
      }
    }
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
    <EditFormModal
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
      title={classroom ? ar.editClassroom : ar.newClassroom}
      width={geoEnabled ? 620 : 540}
    >
      <Stack direction="row" spacing={1.5}>
        <TextField fullWidth size="small" label={ar.classrooms.name} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: Lab 204" />
        <TextField fullWidth size="small" label={ar.classrooms.code} value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: CS-204" />
      </Stack>
      <TextField fullWidth size="small" label={ar.classrooms.building} value={building} onChange={(e) => setBuilding(e.target.value)} placeholder="مثال: مبنى علوم الحاسب" />
      <Stack direction="row" spacing={1.5}>
        <TextField fullWidth size="small" type="number" label={ar.classrooms.capacity} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        <TextField fullWidth size="small" select label={ar.classrooms.status} value={status} onChange={(e) => setStatus(e.target.value as ClassroomStatus)}>
          <MenuItem value="ACTIVE">{ar.classrooms.statuses.ACTIVE}</MenuItem>
          <MenuItem value="INACTIVE">{ar.classrooms.statuses.INACTIVE}</MenuItem>
          <MenuItem value="MAINTENANCE">{ar.classrooms.statuses.MAINTENANCE}</MenuItem>
        </TextField>
      </Stack>
      <FormControlLabel
        control={<Checkbox checked={geoEnabled} onChange={(e) => handleGeoToggle(e.target.checked)} />}
        label={ar.classrooms.geoEnableLabel}
        sx={{ '& .MuiFormControlLabel-label': { fontSize: 13 } }}
      />
      {geoEnabled && (
        <>
          <ClassroomMapPicker
            lat={lat}
            lon={lon}
            radiusMeters={radius}
            onLatLonChange={setLocation}
          />
          <Stack direction="row" spacing={1.5}>
            <TextField
              fullWidth
              size="small"
              label={ar.classrooms.latitude}
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              slotProps={{ htmlInput: { step: 'any' } }}
            />
            <TextField
              fullWidth
              size="small"
              label={ar.classrooms.longitude}
              value={lon}
              onChange={(e) => setLon(e.target.value)}
              slotProps={{ htmlInput: { step: 'any' } }}
            />
          </Stack>
          <TextField
            fullWidth
            size="small"
            type="number"
            label={ar.classrooms.radius}
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            slotProps={{ htmlInput: { min: 5 } }}
          />
        </>
      )}
      {err && <Alert severity="error">{err}</Alert>}
    </EditFormModal>
  );
}

