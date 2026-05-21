import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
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
      <Box sx={{ mb: 3 }}>
        <Typography variant="overline" color="text.secondary">{ar.reports.title}</Typography>
        <Typography variant="h1">تصدير الحضور</Typography>
      </Box>
      <Box>
        <Card sx={{ maxWidth: 520 }}>
          <CardContent>
            <Typography variant="body2" sx={{ mb: 2 }}>
              إنشاء ملف Excel يحتوي على سجلات حضور كل الجلسات المنتهية.
            </Typography>
            <TextField
              fullWidth
              size="small"
              select
              label="المجموعة (اختياري)"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              sx={{ mb: 2 }}
            >
              <MenuItem value="">{ar.reports.allGroups}</MenuItem>
              {groups.map((g) => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
            </TextField>
            <Btn variant="primary" onClick={download} disabled={downloading}>
              {downloading ? 'جارٍ التجهيز…' : '⬇ تنزيل .xlsx'}
            </Btn>
          </CardContent>
        </Card>
      </Box>
    </>
  );
}
