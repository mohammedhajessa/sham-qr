import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('ADMIN'));

// Colleges
router.get('/colleges', async (req, res, next) => {
  try {
    const colleges = await prisma.college.findMany({ orderBy: { name: 'asc' } });
    res.json(colleges);
  } catch (err) { next(err); }
});

router.post('/colleges', async (req, res, next) => {
  try {
    const { name, code, description } = z.object({ name: z.string().min(1), code: z.string().optional(), description: z.string().optional() }).parse(req.body);
    const existing = await prisma.college.findUnique({ where: { name } });
    if (existing) throw conflict('College name already exists');
    const college = await prisma.college.create({ data: { name, code, description } });
    res.status(201).json(college);
  } catch (err) { next(err); }
});

router.patch('/colleges/:id', async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().min(1).optional(), code: z.string().nullable().optional(), description: z.string().nullable().optional() }).parse(req.body);
    const college = await prisma.college.update({ where: { id: req.params.id }, data });
    res.json(college);
  } catch (err) { next(err); }
});

router.delete('/colleges/:id', async (req, res, next) => {
  try {
    await prisma.college.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) { next(err); }
});

// Departments
router.get('/departments', async (req, res, next) => {
  try {
    const { collegeId } = req.query;
    const where = collegeId ? { collegeId: String(collegeId) } : {};
    const departments = await prisma.department.findMany({ where, include: { college: true }, orderBy: { name: 'asc' } });
    res.json(departments);
  } catch (err) { next(err); }
});

router.post('/departments', async (req, res, next) => {
  try {
    const { collegeId, name, code, description } = z.object({ collegeId: z.string().min(1), name: z.string().min(1), code: z.string().optional(), description: z.string().optional() }).parse(req.body);
    const existing = await prisma.department.findUnique({ where: { collegeId_name: { collegeId, name } } });
    if (existing) throw conflict('Department name already exists in this college');
    const department = await prisma.department.create({ data: { collegeId, name, code, description } });
    res.status(201).json(department);
  } catch (err) { next(err); }
});

router.patch('/departments/:id', async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().min(1).optional(), code: z.string().nullable().optional(), description: z.string().nullable().optional() }).parse(req.body);
    const department = await prisma.department.update({ where: { id: req.params.id }, data });
    res.json(department);
  } catch (err) { next(err); }
});

router.delete('/departments/:id', async (req, res, next) => {
  try {
    await prisma.department.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (err) { next(err); }
});

export default router;
