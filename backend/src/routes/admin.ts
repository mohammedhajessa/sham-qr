import { Router } from 'express';
import { z } from 'zod';
import ExcelJS from 'exceljs';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { hashPassword } from '../services/auth.js';
import { parsePaging, paged } from '../lib/pagination.js';
import { writeAudit } from '../services/audit.js';

const router = Router();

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

async function resolveCollegeAndDepartment(collegeName?: string | null, departmentName?: string | null) {
  let collegeId: string | null = null;
  let departmentId: string | null = null;

  if (collegeName) {
    const coll = await prisma.college.upsert({
      where: { name: collegeName },
      update: {},
      create: { name: collegeName },
    });
    collegeId = coll.id;
  }

  if (departmentName) {
    if (!collegeId) {
      const defaultColl = await prisma.college.upsert({
        where: { name: 'Unknown College' },
        update: {},
        create: { name: 'Unknown College' },
      });
      collegeId = defaultColl.id;
    }
    const dept = await prisma.department.upsert({
      where: { collegeId_name: { collegeId, name: departmentName } },
      update: {},
      create: { collegeId, name: departmentName },
    });
    departmentId = dept.id;
  }

  return { collegeId, departmentId };
}

router.use(requireAuth, requireRole('ADMIN'));

// ---------------------------------------------------------------------------
// Users (teachers + admins)
// ---------------------------------------------------------------------------

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(1),
  role: z.enum(['ADMIN', 'TEACHER']),
});

const userListQuery = z.object({
  role: z.enum(['ADMIN', 'TEACHER', 'STUDENT']).optional(),
  search: z.string().optional(),
});

router.get('/users', async (req, res, next) => {
  try {
    const { role, search } = userListQuery.parse(req.query);
    const { page, limit, skip, take } = parsePaging(req.query);
    const where = {
      ...(role ? { role } : { role: { in: ['ADMIN', 'TEACHER'] as string[] } }),
      ...(search
        ? {
            OR: [
              { email: { contains: search } },
              { fullName: { contains: search } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, email: true, fullName: true, role: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.user.count({ where }),
    ]);
    res.json(paged(rows, total, page, limit));
  } catch (err) {
    next(err);
  }
});

const updateUserSchema = z
  .object({
    email: z.string().email().optional(),
    fullName: z.string().min(1).optional(),
    role: z.enum(['ADMIN', 'TEACHER']).optional(),
    password: z.string().min(6).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });

router.patch('/users/:id', async (req, res, next) => {
  try {
    const data = updateUserSchema.parse(req.body);
    const patch: Record<string, unknown> = {};
    if (data.email) patch.email = data.email;
    if (data.fullName) patch.fullName = data.fullName;
    if (data.role) patch.role = data.role;
    if (data.password) patch.passwordHash = await hashPassword(data.password);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: patch,
      select: { id: true, email: true, fullName: true, role: true },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

router.post('/users', async (req, res, next) => {
  try {
    const data = createUserSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw conflict('Email already in use');
    const user = await prisma.user.create({
      data: {
        email: data.email,
        fullName: data.fullName,
        role: data.role,
        passwordHash: await hashPassword(data.password),
      },
      select: { id: true, email: true, fullName: true, role: true },
    });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------

const createStudentSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(1),
  universityNumber: z.string().min(1),
  level: z.enum(['1', '2', '3', '4', '5', '6']).optional(),
  department: z.string().min(1).optional(),
  college: z.string().min(1).optional(),
});

const studentListQuery = z.object({
  search:     z.string().optional(),
  department: z.string().optional(),
  college:    z.string().optional(),
  level:      z.enum(['1','2','3','4','5','6']).optional(),
});

router.get('/students/meta', async (_req, res, next) => {
  try {
    const [depts, colleges, levels] = await Promise.all([
      prisma.department.findMany({ select: { name: true }, orderBy: { name: 'asc' } }),
      prisma.college.findMany({ select: { name: true }, orderBy: { name: 'asc' } }),
      prisma.student.findMany({
        where:   { level: { not: null } },
        select:  { level: true },
        distinct: ['level'],
        orderBy: { level: 'asc' },
      }),
    ]);
    res.json({
      departments: depts.map((d) => d.name),
      colleges:    colleges.map((c) => c.name),
      levels:      levels.map((l) => l.level!),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/students', async (req, res, next) => {
  try {
    const { search, department, college, level } = studentListQuery.parse(req.query);
    const { page, limit, skip, take } = parsePaging(req.query);

    const AND: object[] = [];
    if (search) {
      AND.push({
        OR: [
          { universityNumber: { contains: search } },
          { user: { email: { contains: search } } },
          { user: { fullName: { contains: search } } },
        ],
      });
    }
    if (department) AND.push({ department });
    if (college)    AND.push({ college });
    if (level)      AND.push({ level });

    const where = AND.length ? { AND } : {};

    const [rows, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: {
          user: { select: { email: true, fullName: true } },
          binding: { select: { deviceFingerprint: true, firstSeenAt: true } },
          _count: { select: { groups: true } },
          college: true,
          department: true,
        },
        orderBy: { universityNumber: 'asc' },
        skip,
        take,
      }),
      prisma.student.count({ where }),
    ]);
    res.json(
      paged(
        rows.map((s) => ({
          id: s.id,
          universityNumber: s.universityNumber,
          level: s.level ?? null,
          department: s.department?.name ?? null,
          college: s.college?.name ?? null,
          email: s.user.email,
          fullName: s.user.fullName,
          groupsCount: s._count.groups,
          deviceBound: !!s.binding,
          deviceBoundAt: s.binding?.firstSeenAt ?? null,
        })),
        total,
        page,
        limit,
      ),
    );
  } catch (err) {
    next(err);
  }
});

const updateStudentSchema = z
  .object({
    universityNumber: z.string().min(1).nullable().optional(),
    level: z.enum(['1', '2', '3', '4', '5', '6']).nullable().optional(),
    department: z.string().min(1).nullable().optional(),
    college: z.string().min(1).nullable().optional(),
    email: z.string().email().optional(),
    fullName: z.string().min(1).optional(),
    password: z.string().min(6).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });

router.patch('/students/:id', async (req, res, next) => {
  try {
    const data = updateStudentSchema.parse(req.body);
    const student = await prisma.student.findUnique({
      where: { id: req.params.id },
      include: { user: true, college: true, department: true },
    });
    if (!student) throw notFound('Student not found');
    const userPatch: Record<string, unknown> = {};
    if (data.email) userPatch.email = data.email;
    if (data.fullName) userPatch.fullName = data.fullName;
    if (data.password) userPatch.passwordHash = await hashPassword(data.password);
    const studentPatch: Record<string, unknown> = {};
    if (data.universityNumber !== undefined) studentPatch.universityNumber = data.universityNumber;
    if (data.level !== undefined) studentPatch.level = data.level;
    if (data.department !== undefined || data.college !== undefined) {
      const { collegeId, departmentId } = await resolveCollegeAndDepartment(
        data.college !== undefined ? data.college : student.college?.name,
        data.department !== undefined ? data.department : student.department?.name
      );
      if (data.college !== undefined) studentPatch.collegeId = data.college === null ? null : collegeId;
      if (data.department !== undefined) studentPatch.departmentId = data.department === null ? null : departmentId;
    }
    await prisma.$transaction([
      Object.keys(userPatch).length
        ? prisma.user.update({ where: { id: student.userId }, data: userPatch })
        : prisma.user.findUnique({ where: { id: student.userId } }),
      Object.keys(studentPatch).length
        ? prisma.student.update({ where: { id: student.id }, data: studentPatch })
        : prisma.student.findUnique({ where: { id: student.id } }),
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Reset device binding (e.g. student replaced their phone)
router.post('/device-bindings/:studentId/reset', async (req, res, next) => {
  try {
    if (!req.params.studentId) throw badRequest('studentId is required');
    const binding = await prisma.deviceBinding.findUnique({
      where: { studentId: req.params.studentId },
    });
    if (!binding) {
      res.json({ ok: true, hadBinding: false });
      return;
    }
    await prisma.deviceBinding.delete({ where: { studentId: req.params.studentId } });
    void writeAudit({
      actorId: req.user?.sub ?? null,
      actorRole: req.user?.role ?? null,
      action: 'admin.device_binding.reset',
      resource: `student:${req.params.studentId}`,
      metadata: { previousFingerprint: binding.deviceFingerprint },
      requestId: req.requestId ?? null,
    });
    res.json({ ok: true, hadBinding: true });
  } catch (err) {
    next(err);
  }
});

router.post('/students', async (req, res, next) => {
  try {
    const data = createStudentSchema.parse(req.body);
    const existingEmail = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingEmail) throw conflict('Email already in use');
    const existingNo = await prisma.student.findUnique({ where: { universityNumber: data.universityNumber } });
    if (existingNo) throw conflict('University number already in use');

    const { collegeId, departmentId } = await resolveCollegeAndDepartment(data.college, data.department);
    const student = await prisma.student.create({
      data: {
        universityNumber: data.universityNumber,
        level: data.level,
        department: departmentId ? { connect: { id: departmentId } } : undefined,
        college: collegeId ? { connect: { id: collegeId } } : undefined,
        user: {
          create: {
            email: data.email,
            fullName: data.fullName,
            role: 'STUDENT',
            passwordHash: await hashPassword(data.password),
          },
        },
      },
      include: { user: { select: { email: true, fullName: true } }, college: true, department: true },
    });
    res.status(201).json({
      id: student.id,
      universityNumber: student.universityNumber,
      level: student.level,
      department: student.department?.name ?? null,
      college: student.college?.name ?? null,
      email: student.user.email,
      fullName: student.user.fullName,
    });
  } catch (err) {
    next(err);
  }
});

// Bulk import from Excel. Expects headers: universityNumber, fullName, email, password
router.post('/students/import', async (req, res, next) => {
  try {
    const { fileBase64 } = z.object({ fileBase64: z.string().min(1) }).parse(req.body);
    const buf = Buffer.from(fileBase64, 'base64');
    const wb = new ExcelJS.Workbook();
    // exceljs types expect its own Buffer alias; cast is safe.
    await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
    const sheet = wb.worksheets[0];
    if (!sheet) throw badRequest('Workbook has no sheets');

    const headerRow = sheet.getRow(1);
    const headers: Record<string, number> = {};
    headerRow.eachCell((cell, col) => {
      headers[String(cell.value).trim().toLowerCase()] = col;
    });

    const required = ['universitynumber', 'fullname', 'email', 'password'];
    for (const h of required) {
      if (!headers[h]) throw badRequest(`Missing column: ${h}`);
    }

    const results = { created: 0, skipped: 0, errors: [] as { row: number; reason: string }[] };
    for (let i = 2; i <= sheet.rowCount; i += 1) {
      const row = sheet.getRow(i);
      const universityNumber = String(row.getCell(headers.universitynumber!).value ?? '').trim();
      const fullName = String(row.getCell(headers.fullname!).value ?? '').trim();
      const emailCell = row.getCell(headers.email!).value;
      const email =
        typeof emailCell === 'object' && emailCell && 'text' in emailCell
          ? String((emailCell as { text: string }).text).trim()
          : String(emailCell ?? '').trim();
      const password = String(row.getCell(headers.password!).value ?? '').trim();
      if (!universityNumber && !email) continue;
      if (!universityNumber || !fullName || !email || !password) {
        results.errors.push({ row: i, reason: 'Missing required field' });
        continue;
      }
      try {
        await prisma.student.create({
          data: {
            universityNumber,
            user: {
              create: {
                email,
                fullName,
                role: 'STUDENT',
                passwordHash: await hashPassword(password),
              },
            },
          },
        });
        results.created += 1;
      } catch (err: unknown) {
        results.skipped += 1;
        results.errors.push({
          row: i,
          reason: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    res.json(results);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Import wizard — preview (no writes) + commit (insert + optional enrol)
// ---------------------------------------------------------------------------

type ParsedImportRow = {
  row: number;
  universityNumber: string;
  fullName: string;
  email: string;
  password: string;
  valid: boolean;
  warnings: string[];
};

async function parseImportWorkbook(fileBase64: string): Promise<ParsedImportRow[]> {
  const buf = Buffer.from(fileBase64, 'base64');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
  const sheet = wb.worksheets[0];
  if (!sheet) throw badRequest('Workbook has no sheets');

  const headerRow = sheet.getRow(1);
  const headers: Record<string, number> = {};
  headerRow.eachCell((cell, col) => {
    headers[String(cell.value).trim().toLowerCase()] = col;
  });
  for (const h of ['universitynumber', 'fullname', 'email', 'password']) {
    if (!headers[h]) throw badRequest(`Missing column: ${h}`);
  }

  const rows: ParsedImportRow[] = [];
  for (let i = 2; i <= sheet.rowCount; i += 1) {
    const row = sheet.getRow(i);
    const universityNumber = String(row.getCell(headers.universitynumber!).value ?? '').trim();
    const fullName = String(row.getCell(headers.fullname!).value ?? '').trim();
    const emailCell = row.getCell(headers.email!).value;
    const email =
      typeof emailCell === 'object' && emailCell && 'text' in emailCell
        ? String((emailCell as { text: string }).text).trim()
        : String(emailCell ?? '').trim();
    const password = String(row.getCell(headers.password!).value ?? '').trim();
    if (!universityNumber && !email && !fullName) continue;
    rows.push({
      row: i,
      universityNumber,
      fullName,
      email,
      password,
      valid: true,
      warnings: [],
    });
  }
  return rows;
}

const previewImportSchema = z.object({ fileBase64: z.string().min(1) });

router.post('/import/students/preview', async (req, res, next) => {
  try {
    const { fileBase64 } = previewImportSchema.parse(req.body);
    const rows = await parseImportWorkbook(fileBase64);

    const seenUniversityNos = new Set<string>();
    const seenEmails = new Set<string>();
    for (const r of rows) {
      if (!r.universityNumber) r.warnings.push('Missing universityNumber');
      if (!r.fullName) r.warnings.push('Missing fullName');
      if (!r.email) r.warnings.push('Missing email');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) r.warnings.push('Invalid email');
      if (!r.password || r.password.length < 6) r.warnings.push('Password too short (min 6)');
      if (r.universityNumber && seenUniversityNos.has(r.universityNumber))
        r.warnings.push('Duplicate universityNumber in file');
      if (r.email && seenEmails.has(r.email)) r.warnings.push('Duplicate email in file');
      if (r.universityNumber) seenUniversityNos.add(r.universityNumber);
      if (r.email) seenEmails.add(r.email);
    }

    const universityNos = rows.map((r) => r.universityNumber).filter(Boolean);
    const emails = rows.map((r) => r.email).filter(Boolean);
    const [existingByNo, existingByEmail] = await Promise.all([
      universityNos.length
        ? prisma.student.findMany({
            where: { universityNumber: { in: universityNos } },
            select: { universityNumber: true },
          })
        : Promise.resolve([] as { universityNumber: string }[]),
      emails.length
        ? prisma.user.findMany({
            where: { email: { in: emails } },
            select: { email: true },
          })
        : Promise.resolve([] as { email: string }[]),
    ]);
    const dbUniversityNos = new Set(existingByNo.map((s) => s.universityNumber));
    const dbEmails = new Set(existingByEmail.map((u) => u.email));
    for (const r of rows) {
      if (dbUniversityNos.has(r.universityNumber)) r.warnings.push('universityNumber already exists');
      if (dbEmails.has(r.email)) r.warnings.push('email already exists');
      r.valid = r.warnings.length === 0;
    }

    const validCount = rows.filter((r) => r.valid).length;
    res.json({ rows, total: rows.length, validCount });
  } catch (err) {
    next(err);
  }
});

const commitImportSchema = z.object({
  groupId: z.string().min(1).optional(),
  rows: z
    .array(
      z.object({
        universityNumber: z.string().min(1),
        fullName: z.string().min(1),
        email: z.string().email(),
        password: z.string().min(6),
      }),
    )
    .min(1),
});

router.post('/import/students/commit', async (req, res, next) => {
  try {
    const { rows, groupId } = commitImportSchema.parse(req.body);
    if (groupId) {
      const group = await prisma.group.findUnique({ where: { id: groupId } });
      if (!group) throw badRequest('Invalid groupId');
    }
    const result = {
      created: 0,
      skipped: 0,
      errors: [] as { universityNumber: string; reason: string }[],
    };
    for (const r of rows) {
      try {
        const student = await prisma.student.create({
          data: {
            universityNumber: r.universityNumber,
            user: {
              create: {
                email: r.email,
                fullName: r.fullName,
                role: 'STUDENT',
                passwordHash: await hashPassword(r.password),
              },
            },
          },
        });
        if (groupId) {
          await prisma.groupStudent.create({
            data: { groupId, studentId: student.id },
          });
        }
        result.created += 1;
      } catch (err) {
        result.skipped += 1;
        result.errors.push({
          universityNumber: r.universityNumber,
          reason: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Classrooms
// ---------------------------------------------------------------------------

const classroomSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1).nullable().optional(),
  building: z.string().min(1).nullable().optional(),
  capacity: z.number().int().positive(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE']).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  radiusMeters: z.number().int().positive().max(10_000).nullable().optional(),
});

const updateClassroomSchema = classroomSchema.partial().refine(
  (v) => Object.keys(v).length > 0,
  { message: 'No fields to update' },
);

router.get('/classrooms', async (_req, res, next) => {
  try {
    res.json(await prisma.classroom.findMany({ orderBy: { name: 'asc' } }));
  } catch (err) {
    next(err);
  }
});

router.post('/classrooms', async (req, res, next) => {
  try {
    const data = classroomSchema.parse(req.body);
    const room = await prisma.classroom.create({ data });
    res.status(201).json(room);
  } catch (err) {
    next(err);
  }
});

router.patch('/classrooms/:id', async (req, res, next) => {
  try {
    const data = updateClassroomSchema.parse(req.body);
    const room = await prisma.classroom.update({ where: { id: req.params.id }, data });
    res.json(room);
  } catch (err) {
    next(err);
  }
});

router.delete('/classrooms/:id', async (req, res, next) => {
  try {
    await prisma.classroom.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------

const courseLevelSchema = z.enum(['1', '2', '3', '4', '5', '6']);

const courseSchema = z.object({
  name:        z.string().min(1),
  code:        z.string().min(1).max(20),
  description: z.string().optional(),
  college:     z.string().min(1).optional(),
  department:  z.string().min(1).optional(),
  creditHours: z.number().int().positive().max(20).optional(),
  semester:    z.enum(['1', '2', 'summer']).optional(),
  level:       courseLevelSchema.optional(),
});

const updateCourseSchema = courseSchema
  .partial()
  .extend({ level: z.union([courseLevelSchema, z.null()]).optional() })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });

const courseListQuery = z.object({
  search:     z.string().optional(),
  college:    z.string().optional(),
  department: z.string().optional(),
  level:      courseLevelSchema.optional(),
});

router.get('/courses/meta', async (_req, res, next) => {
  try {
    const [colleges, departments] = await Promise.all([
      prisma.college.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
      prisma.department.findMany({ select: { id: true, name: true, collegeId: true }, orderBy: { name: 'asc' } }),
    ]);
    res.json({ colleges, departments });
  } catch (err) {
    next(err);
  }
});

router.get('/courses', async (req, res, next) => {
  try {
    const { search, college, department, level } = courseListQuery.parse(req.query);
    const where: Record<string, unknown> = {};
    if (college)    where.college    = { name: college };
    if (department) where.department = { name: department };
    if (level)      where.level      = level;
    if (search) {
      (where as Record<string, unknown>).OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ];
    }
    const courses = await prisma.course.findMany({
      where,
      include: { _count: { select: { groups: true } }, college: true, department: true },
      orderBy: { name: 'asc' },
    });
    res.json(courses.map(c => ({
      ...c,
      college: c.college?.name ?? null,
      department: c.department?.name ?? null,
    })));
  } catch (err) {
    next(err);
  }
});

router.post('/courses', async (req, res, next) => {
  try {
    const data = courseSchema.parse(req.body);
    const { college, department, ...courseFields } = data;
    const { collegeId, departmentId } = await resolveCollegeAndDepartment(college, department);
    try {
      const course = await prisma.course.create({
        data: {
          name: courseFields.name,
          code: courseFields.code.toUpperCase(),
          description: courseFields.description,
          creditHours: courseFields.creditHours,
          semester: courseFields.semester,
          level: courseFields.level,
          collegeId,
          departmentId,
        },
        include: { _count: { select: { groups: true } }, college: true, department: true },
      });
      res.status(201).json({...course, college: course.college?.name ?? null, department: course.department?.name ?? null});
    } catch (e: unknown) {
      if ((e as { code?: string }).code === 'P2002') throw conflict('Course code already exists');
      throw e;
    }
  } catch (err) {
    next(err);
  }
});

router.patch('/courses/:id', async (req, res, next) => {
  try {
    const data = updateCourseSchema.parse(req.body);
    const patch: Record<string, unknown> = { ...data, ...(data.code ? { code: data.code.toUpperCase() } : {}) };
    if (data.college !== undefined || data.department !== undefined) {
      const course = await prisma.course.findUnique({ where: { id: req.params.id }, include: { college: true, department: true } });
      const collegeName = data.college !== undefined ? data.college : course?.college?.name ?? null;
      const departmentName = data.department !== undefined ? data.department : course?.department?.name ?? null;
      const { collegeId, departmentId } = await resolveCollegeAndDepartment(collegeName, departmentName);
      patch.collegeId = data.college === null ? null : collegeId;
      patch.departmentId = data.department === null ? null : departmentId;
      delete patch.college;
      delete patch.department;
    }
    try {
      const course = await prisma.course.update({
        where: { id: req.params.id },
        data: patch,
        include: { _count: { select: { groups: true } }, college: true, department: true },
      });
      res.json({...course, college: course.college?.name ?? null, department: course.department?.name ?? null});
    } catch (e: unknown) {
      if ((e as { code?: string }).code === 'P2002') throw conflict('Course code already exists');
      throw e;
    }
  } catch (err) {
    next(err);
  }
});

router.delete('/courses/:id', async (req, res, next) => {
  try {
    const count = await prisma.group.count({ where: { courseId: req.params.id } });
    if (count > 0) throw conflict('Course has groups; remove or reassign them first');
    await prisma.course.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------

function deriveGroupName(
  courseName: string,
  groupType: string | null | undefined,
  groupNumber: string | null | undefined,
): string {
  const typePart = groupType === 'theoretical' ? 'نظري'
                 : groupType === 'practical'    ? 'عملي'
                 : '';
  const numPart = groupNumber ? ` ${groupNumber}` : '';
  return `${courseName}${typePart ? ` - ${typePart}${numPart}` : ''}`;
}

const groupSchema = z.object({
  courseId:    z.string().min(1).optional(),
  teacherId:   z.string().min(1),
  groupType:   z.enum(['theoretical', 'practical']).optional(),
  groupNumber: z.string().min(1).optional(),
  name:        z.string().min(1).optional(),
  maxStudents: z.number().int().positive().optional().nullable(),
});

const groupListQuery = z.object({
  courseId:  z.string().optional(),
  teacherId: z.string().optional(),
  groupType: z.enum(['theoretical', 'practical']).optional(),
  search:    z.string().optional(),
});

router.get('/groups', async (req, res, next) => {
  try {
    const { courseId, teacherId, groupType, search } = groupListQuery.parse(req.query);
    const { page, limit, skip, take } = parsePaging(req.query);
    const where: Record<string, unknown> = {};
    if (courseId)  where.courseId  = courseId;
    if (teacherId) where.teacherId = teacherId;
    if (groupType) where.groupType = groupType;
    if (search)    where.name = { contains: search };
    const [rows, total] = await Promise.all([
      prisma.group.findMany({
        where,
        include: {
          course:    { select: { id: true, name: true, code: true } },
          teacher:   { select: { id: true, fullName: true, email: true } },
          schedules: true,
          _count:    { select: { students: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.group.count({ where }),
    ]);
    res.json(paged(rows, total, page, limit));
  } catch (err) {
    next(err);
  }
});

const updateGroupSchema = z
  .object({
    courseId:    z.string().min(1).nullable().optional(),
    name:        z.string().min(1).optional(),
    teacherId:   z.string().min(1).optional(),
    groupType:   z.enum(['theoretical', 'practical']).nullable().optional(),
    groupNumber: z.string().min(1).nullable().optional(),
    maxStudents: z.number().int().positive().nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });

router.patch('/groups/:id', async (req, res, next) => {
  try {
    const data = updateGroupSchema.parse(req.body);
    if (data.teacherId) {
      const t = await prisma.user.findUnique({ where: { id: data.teacherId } });
      if (!t || t.role !== 'TEACHER') throw badRequest('Invalid teacherId');
    }
    // Re-derive name if course or type/number changed
    const existing = await prisma.group.findUnique({ where: { id: req.params.id }, include: { course: true } });
    if (!existing) throw notFound('Group not found');
    const courseId = data.courseId !== undefined ? data.courseId : existing.courseId;
    const groupType = data.groupType !== undefined ? data.groupType : existing.groupType;
    const groupNumber = data.groupNumber !== undefined ? data.groupNumber : existing.groupNumber;
    let name = data.name ?? existing.name;
    if (courseId) {
      const course = await prisma.course.findUnique({ where: { id: courseId } });
      if (!course) throw badRequest('Invalid courseId');
      name = deriveGroupName(course.name, groupType, groupNumber);
    }
    try {
      const group = await prisma.group.update({
        where: { id: req.params.id },
        data: { ...data, name },
        include: { course: { select: { id: true, name: true, code: true } }, schedules: true },
      });
      res.json(group);
    } catch (e: unknown) {
      if ((e as { code?: string }).code === 'P2002') {
        throw conflict('A group with the same course, type, and number already exists');
      }
      throw e;
    }
  } catch (err) {
    next(err);
  }
});

router.post('/groups', async (req, res, next) => {
  try {
    const data = groupSchema.parse(req.body);
    const teacher = await prisma.user.findUnique({ where: { id: data.teacherId } });
    if (!teacher || teacher.role !== 'TEACHER') throw badRequest('Invalid teacherId');
    let name = data.name ?? '';
    if (data.courseId) {
      const course = await prisma.course.findUnique({ where: { id: data.courseId } });
      if (!course) throw badRequest('Invalid courseId');
      name = deriveGroupName(course.name, data.groupType, data.groupNumber);
    }
    if (!name) throw badRequest('name is required when no courseId is provided');
    try {
      const group = await prisma.group.create({
        data: { courseId: data.courseId, teacherId: data.teacherId, groupType: data.groupType, groupNumber: data.groupNumber, name },
        include: { course: { select: { id: true, name: true, code: true } }, schedules: true },
      });
      res.status(201).json(group);
    } catch (e: unknown) {
      if ((e as { code?: string }).code === 'P2002') {
        throw conflict('A group with the same course, type, and number already exists');
      }
      throw e;
    }
  } catch (err) {
    next(err);
  }
});

// Schedule sub-routes

const scheduleSchema = z
  .object({
    dayOfWeek: z.enum(['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI']),
    // Accept HH:MM or HH:MM:SS (browsers may append seconds) and normalise to HH:MM
    startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Must be HH:MM').transform((v) => v.slice(0, 5)),
    endTime:   z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Must be HH:MM').transform((v) => v.slice(0, 5)),
  })
  .refine((v) => v.startTime < v.endTime, { message: 'startTime must be before endTime' });

router.get('/groups/:id/schedules', async (req, res, next) => {
  try {
    const schedules = await prisma.schedule.findMany({ where: { groupId: req.params.id } });
    res.json(schedules);
  } catch (err) {
    next(err);
  }
});

router.post('/groups/:id/schedules', async (req, res, next) => {
  try {
    const group = await prisma.group.findUnique({ where: { id: req.params.id } });
    if (!group) throw notFound('Group not found');
    const data = scheduleSchema.parse(req.body);
    const slot = await prisma.schedule.create({ data: { ...data, groupId: req.params.id } });
    res.status(201).json(slot);
  } catch (err) {
    next(err);
  }
});

async function detectTeacherConflicts(
  teacherId: string,
  excludeGroupId: string,
  slots: { dayOfWeek: string; startTime: string; endTime: string }[],
): Promise<{ day: string; time: string; groupName: string }[]> {
  const teacherSchedules = await prisma.schedule.findMany({
    where: { group: { teacherId, id: { not: excludeGroupId } } },
    include: { group: { select: { name: true } } },
  });
  const conflicts: { day: string; time: string; groupName: string }[] = [];
  for (const slot of slots) {
    for (const ts of teacherSchedules) {
      if (ts.dayOfWeek !== slot.dayOfWeek) continue;
      if (!(ts.endTime <= slot.startTime || ts.startTime >= slot.endTime)) {
        conflicts.push({ day: slot.dayOfWeek, time: `${slot.startTime}–${slot.endTime}`, groupName: ts.group.name });
      }
    }
  }
  return conflicts;
}

router.put('/groups/:id/schedules', async (req, res, next) => {
  try {
    const group = await prisma.group.findUnique({ where: { id: req.params.id } });
    if (!group) throw notFound('Group not found');
    const { slots } = z.object({ slots: z.array(scheduleSchema) }).parse(req.body);
    // Reject overlapping slots within the same group (same day, overlapping time)
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        const a = slots[i]!, b = slots[j]!;
        if (a.dayOfWeek === b.dayOfWeek && !(a.endTime <= b.startTime || b.endTime <= a.startTime)) {
          throw badRequest(`Overlapping slots on ${a.dayOfWeek}: ${a.startTime}–${a.endTime} and ${b.startTime}–${b.endTime}`);
        }
      }
    }
    const [conflicts, created] = await Promise.all([
      detectTeacherConflicts(group.teacherId, req.params.id, slots),
      prisma.$transaction([
        prisma.schedule.deleteMany({ where: { groupId: req.params.id } }),
        ...slots.map((s) => prisma.schedule.create({ data: { ...s, groupId: req.params.id } })),
      ]),
    ]);
    res.json({ schedules: created.slice(1), conflicts });
  } catch (err) {
    next(err);
  }
});

router.delete('/groups/:id/schedules/:scheduleId', async (req, res, next) => {
  try {
    await prisma.schedule.delete({ where: { id: req.params.scheduleId } });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.post('/groups/:id/students', async (req, res, next) => {
  try {
    const { studentIds } = z
      .object({ studentIds: z.array(z.string().min(1)).min(1).max(500) })
      .parse(req.body);

    const group = await prisma.group.findUnique({ where: { id: req.params.id } });
    if (!group) throw notFound('Group not found');

    // Validate that all submitted IDs correspond to real students.
    const existing = await prisma.student.findMany({
      where: { id: { in: studentIds } },
      select: { id: true },
    });
    const existingSet = new Set(existing.map((s) => s.id));
    const notFound_ = studentIds.filter((id) => !existingSet.has(id));

    // Find which ones are already enrolled to avoid noisy duplicate errors.
    const alreadyEnrolled = await prisma.groupStudent.findMany({
      where: { groupId: group.id, studentId: { in: studentIds } },
      select: { studentId: true },
    });
    const enrolledSet = new Set(alreadyEnrolled.map((r) => r.studentId));
    const toAdd = studentIds.filter((id) => existingSet.has(id) && !enrolledSet.has(id));

    // Enforce enrollment cap if set
    if (group.maxStudents !== null && toAdd.length > 0) {
      const currentCount = await prisma.groupStudent.count({ where: { groupId: group.id } });
      if (currentCount + toAdd.length > group.maxStudents) {
        throw conflict(`Enrollment would exceed group capacity (${group.maxStudents}). Currently ${currentCount} enrolled, trying to add ${toAdd.length}.`);
      }
    }

    if (toAdd.length > 0) {
      await prisma.groupStudent.createMany({
        data: toAdd.map((studentId) => ({ groupId: group.id, studentId })),
      });
    }

    res.status(201).json({
      added: toAdd.length,
      alreadyEnrolled: alreadyEnrolled.length,
      notFound: notFound_,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/groups/:id/students', async (req, res, next) => {
  try {
    const rows = await prisma.groupStudent.findMany({
      where: { groupId: req.params.id },
      include: { student: { include: { user: true, department: true, college: true } } },
      orderBy: { student: { universityNumber: 'asc' } },
    });
    res.json(
      rows.map((r) => ({
        id: r.student.id,
        universityNumber: r.student.universityNumber,
        level: r.student.level ?? null,
        department: r.student.department ?? null,
        college: r.student.college ?? null,
        fullName: r.student.user.fullName,
        email: r.student.user.email,
      })),
    );
  } catch (err) {
    next(err);
  }
});

router.delete('/groups/:groupId/students/:studentId', async (req, res, next) => {
  try {
    await prisma.groupStudent.delete({
      where: {
        groupId_studentId: {
          groupId: req.params.groupId,
          studentId: req.params.studentId,
        },
      },
    });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

const switchGroupSchema = z.object({
  studentIds: z.array(z.string()).min(1),
  newGroupId: z.string().min(1)
});

router.post('/groups/:groupId/switch-students', async (req, res, next) => {
  try {
    const { studentIds, newGroupId } = switchGroupSchema.parse(req.body);
    const { groupId } = req.params;
    
    if (groupId === newGroupId) {
      throw badRequest('Target group is the same as current group');
    }

    const currentGroup = await prisma.group.findUnique({ where: { id: groupId } });
    if (!currentGroup) throw badRequest('Current group not found');

    const newGroup = await prisma.group.findUnique({ 
      where: { id: newGroupId },
      include: { _count: { select: { students: true } } }
    });
    if (!newGroup) throw badRequest('Target group not found');

    if (currentGroup.groupType !== newGroup.groupType) {
      throw badRequest('Target group must be of the same type (theoretical/practical)');
    }

    // Capacity check
    if (newGroup.maxStudents !== null) {
      const currentCount = newGroup._count.students;
      if (currentCount + studentIds.length > newGroup.maxStudents) {
        throw badRequest(`Target group capacity exceeded. It only has room for ${newGroup.maxStudents - currentCount} more students.`);
      }
    }

    const currentEnrollments = await prisma.groupStudent.findMany({
      where: { groupId, studentId: { in: studentIds } }
    });
    if (currentEnrollments.length !== studentIds.length) {
      throw badRequest('Some students are not in the current group');
    }

    const targetEnrollments = await prisma.groupStudent.findMany({
      where: { groupId: newGroupId, studentId: { in: studentIds } }
    });
    if (targetEnrollments.length > 0) {
      throw conflict('Some students are already in the target group');
    }

    await prisma.$transaction(async (tx) => {
      await tx.groupStudent.deleteMany({
        where: { groupId, studentId: { in: studentIds } }
      });
      await tx.groupStudent.createMany({
        data: studentIds.map(studentId => ({ groupId: newGroupId, studentId }))
      });
    });

    await writeAudit({
      actorId: req.user!.sub,
      actorRole: req.user!.role,
      action: 'SWITCH_STUDENT_GROUP_BULK',
      resource: `Group:${groupId}`,
      metadata: { oldGroupId: groupId, newGroupId, count: studentIds.length, studentIds },
      requestId: req.requestId ?? null,
    });

    res.status(200).json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Parse an Excel roster and return a preview (no writes).
// Excel must have a `universityNumber` column. Other columns (fullName, department…) are
// shown for context only — students must already exist in the system.
const enrollPreviewSchema = z.object({ fileBase64: z.string().min(1) });

router.post('/groups/:id/enroll-preview', async (req, res, next) => {
  try {
    const group = await prisma.group.findUnique({ where: { id: req.params.id } });
    if (!group) throw notFound('Group not found');

    const { fileBase64 } = enrollPreviewSchema.parse(req.body);
    const buf = Buffer.from(fileBase64, 'base64');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
    const sheet = wb.worksheets[0];
    if (!sheet) throw badRequest('Workbook has no sheets');

    // Map header names → column indices (case-insensitive, strip spaces)
    const headerRow = sheet.getRow(1);
    const headers: Record<string, number> = {};
    headerRow.eachCell((cell, col) => {
      headers[String(cell.value ?? '').trim().toLowerCase().replace(/\s+/g, '')] = col;
    });
    if (!headers['universitynumber']) throw badRequest('Missing column: universityNumber');

    // Read all university numbers from the file
    const fileRows: { row: number; universityNumber: string; rawName: string }[] = [];
    for (let i = 2; i <= sheet.rowCount; i++) {
      const r = sheet.getRow(i);
      const universityNumber = String(r.getCell(headers['universitynumber']!).value ?? '').trim();
      if (!universityNumber) continue;
      const nameCol = headers['fullname'] ?? headers['name'] ?? 0;
      const rawName = nameCol ? String(r.getCell(nameCol).value ?? '').trim() : '';
      fileRows.push({ row: i, universityNumber, rawName });
    }

    if (fileRows.length === 0) throw badRequest('No university numbers found in file');

    // Batch lookup
    const universityNos = fileRows.map((r) => r.universityNumber);
    const [found, alreadyEnrolled] = await Promise.all([
      prisma.student.findMany({
        where: { universityNumber: { in: universityNos } },
        select: { id: true, universityNumber: true, level: true, department: true, college: true, user: { select: { fullName: true } } },
      }),
      prisma.groupStudent.findMany({
        where: {
          groupId: group.id,
          student: { universityNumber: { in: universityNos } },
        },
        select: { student: { select: { universityNumber: true } } },
      }),
    ]);

    const foundMap = new Map(found.map((s) => [s.universityNumber, s]));
    const enrolledNos = new Set(alreadyEnrolled.map((r) => r.student.universityNumber));

    type PreviewStatus = 'found' | 'alreadyEnrolled' | 'notFound';
    const rows = fileRows.map((fr) => {
      const s = foundMap.get(fr.universityNumber);
      let status: PreviewStatus;
      if (!s) status = 'notFound';
      else if (enrolledNos.has(fr.universityNumber)) status = 'alreadyEnrolled';
      else status = 'found';
      return {
        row: fr.row,
        universityNumber: fr.universityNumber,
        fullName: s?.user.fullName ?? fr.rawName ?? null,
        department: s?.department ?? null,
        college: s?.college ?? null,
        level: s?.level ?? null,
        studentId: s?.id ?? null,
        status,
      };
    });

    const foundIds = rows.filter((r) => r.status === 'found').map((r) => r.studentId as string);

    res.json({
      rows,
      summary: {
        total: rows.length,
        found: foundIds.length,
        alreadyEnrolled: rows.filter((r) => r.status === 'alreadyEnrolled').length,
        notFound: rows.filter((r) => r.status === 'notFound').length,
      },
      foundIds,
    });
  } catch (err) {
    next(err);
  }
});

// Student schedule — enrolled groups + their schedules
router.get('/students/:id/schedule', async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { fullName: true, email: true } },
        college: true,
        department: true,
        groups: {
          include: {
            group: {
              include: {
                course:    { select: { id: true, name: true, code: true, college: true, department: true, creditHours: true, semester: true } },
                teacher:   { select: { id: true, fullName: true, email: true } },
                schedules: true,
              },
            },
          },
        },
      },
    });
    if (!student) throw notFound('Student not found');
    res.json({
      id: student.id,
      universityNumber: student.universityNumber,
      fullName: student.user.fullName,
      email: student.user.email,
      college: student.college?.name ?? null,
      department: student.department?.name ?? null,
      level: student.level,
      groups: student.groups.map((gs) => gs.group),
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Reports (Excel export)
// ---------------------------------------------------------------------------

router.get('/reports/attendance/preview', async (req, res, next) => {
  try {
    const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : undefined;
    const sessions = await prisma.session.findMany({
      where: { ...(groupId ? { groupId } : {}), state: 'ENDED' },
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

router.get('/reports/attendance.xlsx', async (req, res, next) => {
  try {
    const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : undefined;
    const selectedGroup = groupId
      ? await prisma.group.findUnique({ where: { id: groupId }, select: { name: true } })
      : null;
    const sessions = await prisma.session.findMany({
      where: { ...(groupId ? { groupId } : {}), state: 'ENDED' },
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
    res.setHeader('Content-Disposition', buildAttendanceDisposition(selectedGroup?.name));
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

export default router;
