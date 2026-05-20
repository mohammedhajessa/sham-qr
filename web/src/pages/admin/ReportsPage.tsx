import { useEffect, useState } from 'react';
import { Btn } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import { listGroups, type AdminGroup } from '../../lib/api/admin.js';
import { apiUrl, getAccessToken } from '../../lib/api/client.js';
import ar from '../../lib/ar.js';

export default function ReportsPage() {
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [groupId, setGroupId] = useState('');
  const [downloading, setDownloading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    listGroups().then((r) => setGroups(r.data)).catch(() => setGroups([]));
  }, []);

  const download = async () => {
    setDownloading(true);
    try {
      const p = new URLSearchParams();
      if (groupId) p.set('groupId', groupId);
      const url = apiUrl(`/admin/reports/attendance.xlsx${p.toString() ? `?${p}` : ''}`);
      const res = await fetch(url, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'attendance.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast(ar.reportDownloaded, 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.downloadFailed, 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div className="shell-header">
        <div><div className="shell-subtitle">{ar.reports.title}</div><h1>تصدير الحضور</h1></div>
      </div>
      <div className="shell-body">
        <div className="sa-card sa-card-form">
          <p>إنشاء ملف Excel يحتوي على سجلات حضور كل الجلسات المنتهية.</p>
          <div className="form-field">
            <label className="form-label">المجموعة (اختياري)</label>
            <select className="form-input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">{ar.reports.allGroups}</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <Btn variant="primary" onClick={download} disabled={downloading}>
            {downloading ? 'جارٍ التجهيز…' : '⬇ تنزيل .xlsx'}
          </Btn>
        </div>
      </div>
    </>
  );
}
