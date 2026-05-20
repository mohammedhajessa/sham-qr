import { useEffect, useState } from 'react';
import DataTable, { type Column } from '../../components/DataTable.js';
import Modal from '../../components/Modal.js';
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
        <div>
          <div style={{ fontWeight: 600 }}>{c.name}</div>
          {c.code && <div className="td-muted" style={{ fontFamily: 'var(--sa-font-mono)', fontSize: 11 }}>{c.code}</div>}
        </div>
      ),
    },
    {
      key: 'building',
      header: ar.classrooms.building,
      render: (c) => c.building ?? <span className="td-muted">—</span>,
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
        ? <span className="td-mono" style={{ fontSize: 11 }}>{c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}</span>
        : <span className="td-muted">—</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button className="td-link" onClick={() => setEditing(c)}>{ar.edit}</button>
          <button
            className="td-link"
            style={{ color: 'var(--sa-danger)' }}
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
          >{ar.delete}</button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">{ar.management}</div><h1>{ar.classrooms.title}</h1></div>
        <Btn variant="primary" onClick={() => setCreating(true)}>{ar.classrooms.newRoom}</Btn>
      </div>
      <div className="shell-body">
        <DataTable columns={columns} rows={data} rowKey={(c) => c.id} loading={loading} emptyMessage={ar.noClassrooms} />
      </div>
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
    <Modal
      open
      onClose={onClose}
      title={classroom ? ar.editClassroom : ar.newClassroom}
      width={540}
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>{ar.cancel}</Btn>
          <Btn variant="primary" onClick={submit} disabled={saving}>{saving ? ar.saving : ar.save}</Btn>
        </>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="form-field">
          <label className="form-label">{ar.classrooms.name}</label>
          <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: Lab 204" />
        </div>
        <div className="form-field">
          <label className="form-label">{ar.classrooms.code}</label>
          <input className="form-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="مثال: CS-204" />
        </div>
      </div>
      <div className="form-field">
        <label className="form-label">{ar.classrooms.building}</label>
        <input className="form-input" value={building} onChange={(e) => setBuilding(e.target.value)} placeholder="مثال: مبنى علوم الحاسب" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="form-field">
          <label className="form-label">{ar.classrooms.capacity}</label>
          <input className="form-input" type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label">{ar.classrooms.status}</label>
          <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value as ClassroomStatus)}>
            <option value="ACTIVE">{ar.classrooms.statuses.ACTIVE}</option>
            <option value="INACTIVE">{ar.classrooms.statuses.INACTIVE}</option>
            <option value="MAINTENANCE">{ar.classrooms.statuses.MAINTENANCE}</option>
          </select>
        </div>
      </div>
      <div className="form-field" style={{ marginBottom: 4 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input type="checkbox" checked={geoEnabled} onChange={(e) => setGeoEnabled(e.target.checked)} />
          تفعيل الموقع الجغرافي (وسم التسجيلات خارج النطاق)
        </label>
      </div>
      {geoEnabled && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-field">
              <label className="form-label">{ar.classrooms.latitude}</label>
              <input className="form-input" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="33.5138" />
            </div>
            <div className="form-field">
              <label className="form-label">{ar.classrooms.longitude}</label>
              <input className="form-input" value={lon} onChange={(e) => setLon(e.target.value)} placeholder="36.2765" />
            </div>
          </div>
          <div className="form-field">
            <label className="form-label">{ar.classrooms.radius}</label>
            <input className="form-input" type="number" value={radius} onChange={(e) => setRadius(e.target.value)} />
          </div>
          <GeoPreview lat={lat} lon={lon} />
        </>
      )}
      {err && <p className="form-error">{err}</p>}
    </Modal>
  );
}

function GeoPreview({ lat, lon }: { lat: string; lon: string }) {
  const la = Number(lat);
  const lo = Number(lon);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
  return (
    <div style={{
      position: 'relative',
      height: 120,
      background: 'linear-gradient(135deg, #e0f2fe, #dbeafe)',
      borderRadius: 8,
      border: '1px solid var(--sa-border)',
      overflow: 'hidden',
      marginBottom: 8,
    }}>
      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        width: 12, height: 12, borderRadius: '50%',
        background: 'var(--sa-accent)', transform: 'translate(-50%,-50%)',
        boxShadow: '0 0 0 10px rgba(14,165,160,.25)',
      }} />
      <div style={{
        position: 'absolute', bottom: 6, left: 8,
        fontSize: 11, color: 'var(--sa-fg-2)', fontFamily: 'var(--sa-font-mono)',
      }}>
        {la.toFixed(4)}, {lo.toFixed(4)}
      </div>
    </div>
  );
}
