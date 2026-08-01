import { Router, type NextFunction, type Request, type Response } from 'express';
import ExcelJS from 'exceljs';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { forbidden } from '../lib/errors.js';

const router = Router();
router.use(requireAuth, requireRole('TEACHER', 'ADMIN'));

type AttendancePreviewRow = {
  sessionId: string;
  groupName: string;
  classroomName: string;
  date: string;
  universityNumber: string;
  studentName: string;
  status: string;
  score: number;
  qrValid: boolean;
  soundValid: boolean;
};

function statusLabelAr(status: string): string {
  if (status === 'PRESENT') return 'حاضر';
  if (status === 'FLAGGED') return 'مشروط';
  return 'غائب';
}

/** ASCII-safe filename= + UTF-8 filename* (Node rejects non-ASCII in setHeader). */
function buildAttendanceDisposition(groupName?: string): string {
  const date = new Date().toISOString().slice(0, 10);
  const scope = (groupName?.trim() || 'all-groups')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '_');
  const utf8Name = `attendance_${scope}_${date}.xlsx`;
  const asciiScope =
    scope.replace(/[^\x20-\x7E]/g, '').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'group';
  const asciiName = `attendance_${asciiScope}_${date}.xlsx`;
  return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(utf8Name)}`;
}

// Groups owned by the calling teacher. Admins see all.
router.get('/groups', async (req, res, next) => {
  try {
    const where = req.user!.role === 'ADMIN' ? {} : { teacherId: req.user!.sub };
    const groups = await prisma.group.findMany({
      where,
      include: {
        _count: { select: { students: true, sessions: true } },
        course: { select: { id: true, code: true, name: true } },
        schedules: {
          select: { dayOfWeek: true, startTime: true, endTime: true },
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        },
      },
      orderBy: { name: 'asc' },
    });
    res.json(groups);
  } catch (err) {
    next(err);
  }
});

// Classrooms are a shared pool; teachers need them to create sessions.
router.get('/classrooms', async (_req, res, next) => {
  try {
    const rooms = await prisma.classroom.findMany({ orderBy: { name: 'asc' } });
    res.json(rooms);
  } catch (err) {
    next(err);
  }
});

async function exportOwnedAttendanceReport(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : undefined;
    const teacherScopedWhere =
      req.user!.role === 'ADMIN' ? {} : { teacherId: req.user!.sub };
    let selectedGroupName: string | undefined;

    if (groupId) {
      const owned = await prisma.group.findFirst({
        where: { id: groupId, ...teacherScopedWhere },
        select: { id: true, name: true },
      });
      if (!owned) throw forbidden('You cannot export attendance for this group');
      selectedGroupName = owned.name;
    }

    const sessions = await prisma.session.findMany({
      where: {
        state: 'ENDED',
        group: {
          ...teacherScopedWhere,
          ...(groupId ? { id: groupId } : {}),
        },
      },
      include: {
        group: true,
        classroom: true,
        records: { include: { student: { include: { user: true } } } },
      },
      orderBy: { startAt: 'desc' },
    });

    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet('Attendance');
    sheet.columns = [
      { header: 'المجموعة', key: 'group', width: 24 },
      { header: 'القاعة', key: 'classroom', width: 18 },
      { header: 'التاريخ', key: 'date', width: 24 },
      { header: 'الرقم الجامعي', key: 'universityNumber', width: 18 },
      { header: 'الطالب', key: 'student', width: 30 },
      { header: 'الحالة', key: 'status', width: 14 },
    ];

    for (const s of sessions) {
      for (const r of s.records) {
        sheet.addRow({
          group: s.group.name,
          classroom: s.classroom.name,
          date: s.startAt.toLocaleString('ar-EG'),
          universityNumber: r.student.universityNumber,
          student: r.student.user.fullName,
          status: statusLabelAr(r.status),
        });
      }
    }

    sheet.views = [{ state: 'frozen', ySplit: 1, rightToLeft: true }];
    sheet.autoFilter = 'A1:F1';

    const headerRow = sheet.getRow(1);
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Arial', size: 12 };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1565C0' },
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFB0BEC5' } },
        left: { style: 'thin', color: { argb: 'FFB0BEC5' } },
        bottom: { style: 'thin', color: { argb: 'FFB0BEC5' } },
        right: { style: 'thin', color: { argb: 'FFB0BEC5' } },
      };
    });

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      row.eachCell((cell, colNumber) => {
        const centered = colNumber === 4 || colNumber === 6;
        cell.font = { name: 'Arial', size: 11 };
        cell.alignment = {
          horizontal: centered ? 'center' : 'right',
          vertical: 'middle',
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE0E0E0' } },
          left: { style: 'thin', color: { argb: 'FFE0E0E0' } },
          bottom: { style: 'thin', color: { argb: 'FFE0E0E0' } },
          right: { style: 'thin', color: { argb: 'FFE0E0E0' } },
        };
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', buildAttendanceDisposition(selectedGroupName));
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
}

router.get('/reports/attendance/preview', async (req, res, next) => {
  try {
    const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : undefined;
    const teacherScopedWhere =
      req.user!.role === 'ADMIN' ? {} : { teacherId: req.user!.sub };

    if (groupId) {
      const owned = await prisma.group.findFirst({
        where: { id: groupId, ...teacherScopedWhere },
        select: { id: true },
      });
      if (!owned) throw forbidden('You cannot view attendance preview for this group');
    }

    const sessions = await prisma.session.findMany({
      where: {
        state: 'ENDED',
        group: {
          ...teacherScopedWhere,
          ...(groupId ? { id: groupId } : {}),
        },
      },
      include: {
        group: true,
        classroom: true,
        records: { include: { student: { include: { user: true } } } },
      },
      orderBy: { startAt: 'desc' },
    });

    const rows: AttendancePreviewRow[] = [];
    let present = 0;
    let flagged = 0;
    let absent = 0;

    for (const s of sessions) {
      for (const r of s.records) {
        if (r.status === 'PRESENT') present += 1;
        else if (r.status === 'FLAGGED') flagged += 1;
        else absent += 1;

        rows.push({
          sessionId: s.id,
          groupName: s.group.name,
          classroomName: s.classroom.name,
          date: s.startAt.toISOString(),
          universityNumber: r.student.universityNumber,
          studentName: r.student.user.fullName,
          status: statusLabelAr(r.status),
          score: r.verificationScore,
          qrValid: r.qrValid,
          soundValid: r.soundValid,
        });
      }
    }

    res.json({
      summary: {
        sessions: sessions.length,
        records: rows.length,
        present,
        flagged,
        absent,
      },
      rows: rows.slice(0, 100),
      capped: rows.length > 100,
    });
  } catch (err) {
    next(err);
  }
});

// Teacher export: same layout as admin attendance export, scoped to owned groups.
router.get('/reports/attendance.xlsx', exportOwnedAttendanceReport);
// Backward-compatible alias used by older web client code.
router.get('/reports/groups-attendance.xlsx', exportOwnedAttendanceReport);

export default router;
