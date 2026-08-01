import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { buildApp } from '../app.js';
import { prisma } from '../lib/prisma.js';

const app = buildApp();
let adminToken = '';
let teacherToken = '';
let createdUserId = '';
let createdStudentId = '';
let createdClassroomId = '';
let createdGroupId = '';
let teacherId = '';

beforeAll(async () => {
  const [ar, tr] = await Promise.all([
    request(app).post('/auth/login').send({ email: 'admin@university.edu', password: 'password123' }),
    request(app).post('/auth/login').send({ email: 'altawel@university.edu', password: 'password123' }),
  ]);
  adminToken = ar.body.accessToken;
  teacherToken = tr.body.accessToken;
  teacherId = tr.body.user.id;
});

afterAll(async () => {
  // Clean up resources created during the test run
  if (createdGroupId) await prisma.group.deleteMany({ where: { id: createdGroupId } }).catch(() => {});
  if (createdClassroomId) await prisma.classroom.deleteMany({ where: { id: createdClassroomId } }).catch(() => {});
  if (createdStudentId) {
    const s = await prisma.student.findUnique({ where: { id: createdStudentId } }).catch(() => null);
    if (s) await prisma.user.deleteMany({ where: { id: s.userId } }).catch(() => {});
  }
  if (createdUserId) await prisma.user.deleteMany({ where: { id: createdUserId } }).catch(() => {});
  await prisma.$disconnect();
});

describe('admin — access control', () => {
  it('teacher cannot access /admin/users', async () => {
    const res = await request(app).get('/admin/users').set('Authorization', `Bearer ${teacherToken}`);
    expect(res.status).toBe(403);
  });

  it('unauthenticated request returns 401', async () => {
    const res = await request(app).get('/admin/users');
    expect(res.status).toBe(401);
  });
});

describe('admin — users CRUD', () => {
  it('POST /admin/users creates a user', async () => {
    const res = await request(app)
      .post('/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'testteacher@university.edu', password: 'pass123', fullName: 'Test Teacher', role: 'TEACHER' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('TEACHER');
    createdUserId = res.body.id;
  });

  it('POST /admin/users — duplicate email returns 409', async () => {
    const res = await request(app)
      .post('/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'testteacher@university.edu', password: 'pass123', fullName: 'Dupe', role: 'TEACHER' });
    expect(res.status).toBe(409);
  });

  it('GET /admin/users returns paginated list', async () => {
    const res = await request(app).get('/admin/users').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(typeof res.body.total).toBe('number');
    expect(res.body.pages).toBeGreaterThanOrEqual(1);
  });

  it('GET /admin/users?search= filters by name', async () => {
    const res = await request(app)
      .get('/admin/users?search=Altawel')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((u: { fullName: string }) => u.fullName.includes('Altawel'))).toBe(true);
  });

  it('PATCH /admin/users/:id updates fullName', async () => {
    const res = await request(app)
      .patch(`/admin/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fullName: 'Updated Name' });
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Updated Name');
  });
});

describe('admin — students CRUD', () => {
  it('POST /admin/students creates a student', async () => {
    const res = await request(app)
      .post('/admin/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ universityNumber: 'TEST001', fullName: 'Test Student', email: 'teststudent@university.edu', password: 'pass123' });
    expect(res.status).toBe(201);
    expect(res.body.universityNumber).toBe('TEST001');
    createdStudentId = res.body.id;
  });

  it('GET /admin/students returns paginated list with deviceBound field', async () => {
    const res = await request(app).get('/admin/students').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data[0]).toHaveProperty('deviceBound');
  });

  it('POST /admin/device-bindings/:id/reset — no binding returns hadBinding false', async () => {
    const res = await request(app)
      .post(`/admin/device-bindings/${createdStudentId}/reset`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.hadBinding).toBe(false);
  });
});

describe('admin — classrooms CRUD', () => {
  it('POST /admin/classrooms creates a classroom', async () => {
    const res = await request(app)
      .post('/admin/classrooms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test Room', capacity: 40, latitude: 33.5, longitude: 36.3, radiusMeters: 50 });
    expect(res.status).toBe(201);
    expect(res.body.radiusMeters).toBe(50);
    createdClassroomId = res.body.id;
  });

  it('PATCH /admin/classrooms/:id updates geofence', async () => {
    const res = await request(app)
      .patch(`/admin/classrooms/${createdClassroomId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ radiusMeters: 20 });
    expect(res.status).toBe(200);
    expect(res.body.radiusMeters).toBe(20);
  });

  it('GET /admin/classrooms returns array', async () => {
    const res = await request(app).get('/admin/classrooms').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe('admin — groups CRUD', () => {
  it('POST /admin/groups creates a group', async () => {
    const res = await request(app)
      .post('/admin/groups')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test Group', teacherId });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Test Group');
    createdGroupId = res.body.id;
  });

  it('PATCH /admin/groups/:id updates name', async () => {
    const res = await request(app)
      .patch(`/admin/groups/${createdGroupId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Renamed Group' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Renamed Group');
  });

  it('GET /admin/groups returns array', async () => {
    const res = await request(app).get('/admin/groups').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    // Groups are paginated: route returns { data, total, page, limit, pages }
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});


describe('admin — stats', () => {
  it('GET /admin/stats/overview returns stat shape', async () => {
    const res = await request(app).get('/admin/stats/overview').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(typeof res.body.totalStudents).toBe('number');
    expect(typeof res.body.avgAttendancePct).toBe('number');
  });

  it('GET /admin/stats/attendance-trend returns array of date buckets', async () => {
    const res = await request(app)
      .get('/admin/stats/attendance-trend?days=7')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(7);
    expect(res.body[0]).toHaveProperty('date');
    expect(res.body[0]).toHaveProperty('pct');
  });

  it('GET /admin/audit returns recent entries', async () => {
    const res = await request(app).get('/admin/audit?limit=5').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
