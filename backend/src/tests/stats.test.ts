import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { buildApp } from '../app.js';
import { prisma } from '../lib/prisma.js';

const app = buildApp();
let adminToken = '';

beforeAll(async () => {
  const res = await request(app).post('/auth/login').send({ email: 'admin@university.edu', password: 'password123' });
  adminToken = res.body.accessToken;
});

afterAll(() => prisma.$disconnect());

describe('admin stats', () => {
  it('overview counts are non-negative numbers', async () => {
    const res = await request(app)
      .get('/admin/stats/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    const b = res.body;
    for (const key of ['totalUsers', 'totalTeachers', 'totalStudents', 'totalClassrooms', 'totalGroups', 'sessionsToday', 'activeSessions', 'avgAttendancePct']) {
      expect(typeof b[key]).toBe('number');
      expect(b[key]).toBeGreaterThanOrEqual(0);
    }
  });

  it('overview totalStudents >= seeded 5 students', async () => {
    const res = await request(app)
      .get('/admin/stats/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.body.totalStudents).toBeGreaterThanOrEqual(5);
  });

  it('attendance-trend default returns 14 buckets', async () => {
    const res = await request(app)
      .get('/admin/stats/attendance-trend')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(14);
  });

  it('attendance-trend?days=7 returns exactly 7 buckets', async () => {
    const res = await request(app)
      .get('/admin/stats/attendance-trend?days=7')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(7);
  });

  it('attendance-trend?days=60 is capped at 60 buckets', async () => {
    const res = await request(app)
      .get('/admin/stats/attendance-trend?days=60')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(60);
  });

  it('attendance-trend bucket shape is correct', async () => {
    const res = await request(app)
      .get('/admin/stats/attendance-trend?days=3')
      .set('Authorization', `Bearer ${adminToken}`);
    const bucket = res.body[0];
    expect(bucket).toHaveProperty('date');
    expect(bucket).toHaveProperty('presentCount');
    expect(bucket).toHaveProperty('totalExpected');
    expect(bucket).toHaveProperty('pct');
    expect(typeof bucket.pct).toBe('number');
  });

  it('audit log returns array', async () => {
    const res = await request(app)
      .get('/admin/audit')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('audit log?limit=5 returns at most 5 entries', async () => {
    const res = await request(app)
      .get('/admin/audit?limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeLessThanOrEqual(5);
  });

  it('non-admin cannot access stats', async () => {
    const teacherRes = await request(app).post('/auth/login').send({ email: 'altawel@university.edu', password: 'password123' });
    const res = await request(app)
      .get('/admin/stats/overview')
      .set('Authorization', `Bearer ${teacherRes.body.accessToken}`);
    expect(res.status).toBe(403);
  });
});
