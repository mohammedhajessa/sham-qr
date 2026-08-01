import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import CircularProgress from '@mui/material/CircularProgress';
import { Btn } from '../../components/ui.js';
import { useToast } from '../../hooks/useToast.js';
import {
  listGroups,
  getAttendanceReportPreview,
  type AdminGroup,
  type AttendancePreviewResponse,
} from '../../lib/api/admin.js';
import { apiUrl, getAccessToken } from '../../lib/api/client.js';
import ar from '../../lib/ar.js';

function getDownloadNameFromHeader(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);
  const plainMatch = headerValue.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] ?? null;
}

export default function ReportsPage() {
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [groupId, setGroupId] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<AttendancePreviewResponse | null>(null);
  const toast = useToast();

  useEffect(() => {
    listGroups().then((r) => setGroups(r.data)).catch(() => setGroups([]));
  }, []);

  const download = async () => {
    if (!groupId) {
      toast('يجب اختيار مجموعة أولاً', 'error');
      return;
    }
    setDownloading(true);
    try {
      const p = new URLSearchParams({ groupId });
      const url = apiUrl(`/admin/reports/attendance.xlsx?${p}`);
      const res = await fetch(url, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const fileName = getDownloadNameFromHeader(res.headers.get('content-disposition')) ?? 'attendance.xlsx';
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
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

  const loadPreview = async () => {
    if (!groupId) {
      toast('يجب اختيار مجموعة أولاً', 'error');
      return;
    }
    setPreviewLoading(true);
    try {
      const data = await getAttendanceReportPreview(groupId);
      setPreviewData(data);
    } catch (e) {
      toast(e instanceof Error ? e.message : ar.loadFailed, 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });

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
              required
              label="المجموعة"
              value={groupId}
              onChange={(e) => {
                setGroupId(e.target.value);
                setPreviewData(null);
              }}
              sx={{ mb: 2 }}
            >
              <MenuItem value="" disabled>
                — اختر مجموعة —
              </MenuItem>
              {groups.map((g) => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
            </TextField>
            <Btn variant="primary" onClick={loadPreview} disabled={previewLoading || !groupId}>
              {previewLoading ? 'جارٍ تجهيز المعاينة…' : '👁 معاينة قبل التنزيل'}
            </Btn>
          </CardContent>
        </Card>
      </Box>
      {(previewLoading || previewData) && (
        <Box sx={{ mt: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, gap: 2, flexWrap: 'wrap' }}>
                <Typography variant="h6">معاينة تقرير الحضور</Typography>
                <Btn
                  variant="primary"
                  onClick={download}
                  disabled={downloading || previewLoading || !previewData}
                >
                  {downloading ? 'جارٍ التجهيز…' : '⬇ تنزيل .xlsx'}
                </Btn>
              </Box>
              {previewLoading || !previewData ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress size={30} />
                </Box>
              ) : (
                <>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    الجلسات: {previewData.summary.sessions} | السجلات: {previewData.summary.records} | حاضر: {previewData.summary.present} | مشروط: {previewData.summary.flagged} | غائب: {previewData.summary.absent}
                  </Typography>
                  {previewData.capped && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                      المعاينة تعرض أول 100 سجل فقط.
                    </Typography>
                  )}
                  <TableContainer component={Paper} sx={{ maxHeight: 460 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>المجموعة</TableCell>
                          <TableCell>القاعة</TableCell>
                          <TableCell>التاريخ</TableCell>
                          <TableCell>الرقم الجامعي</TableCell>
                          <TableCell>الطالب</TableCell>
                          <TableCell>الحالة</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {previewData.rows.map((row) => (
                          <TableRow key={`${row.sessionId}-${row.universityNumber}-${row.date}`}>
                            <TableCell>{row.groupName}</TableCell>
                            <TableCell>{row.classroomName}</TableCell>
                            <TableCell>{formatDate(row.date)}</TableCell>
                            <TableCell>{row.universityNumber}</TableCell>
                            <TableCell>{row.studentName}</TableCell>
                            <TableCell>{row.status}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </>
              )}
            </CardContent>
          </Card>
        </Box>
      )}
    </>
  );
}
