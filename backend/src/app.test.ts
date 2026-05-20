import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { buildApp } from './app.js';
import { prisma } from './lib/prisma.js';
import { currentPayload } from './services/token.js';

// Smoke test that exercises the critical path end-to-end against the current
// SQLite database. Requires `npm run db:migrate && npm run db:seed` first.

const app = buildApp();

describe('smoke: login → session → submit', () => {
  let teacherAccess = '';
  let studentAccess = '';
  let groupId = '';
  let classroomId = '';
  let sessionId = '';
  let sessionSecret = '';

  beforeAll(async () => {
    // Verify seeded data exists; skip the suite if it doesn't.
    const teacher = await prisma.user.findUnique({
      where: { email: 'altawel@university.edu' },
    });
    if (!teacher) {
      console.warn('Seed missing — run `npm run db:seed` before smoke tests');
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('teacher can log in', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'altawel@university.edu',
      password: 'password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    teacherAccess = res.body.accessToken;
  });

  it('student can log in', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'maya@university.edu',
      password: 'password123',
    });
    expect(res.status).toBe(200);
    studentAccess = res.body.accessToken;
  });

  it('teacher has at least one group with a classroom available', async () => {
    const groups = await request(app)
      .get('/sessions')
      .set('Authorization', `Bearer ${teacherAccess}`);
    expect(groups.status).toBe(200);

    const group = await prisma.group.findFirst({});
    // Pick the seeded Lab 204 which has geofence enabled — exercises the full pipeline.
    const classroom = await prisma.classroom.findUnique({ where: { name: 'Lab 204' } });
    expect(group).toBeTruthy();
    expect(classroom).toBeTruthy();
    groupId = group!.id;
    classroomId = classroom!.id;
  });

  it('teacher creates and activates a session', async () => {
    const create = await request(app)
      .post('/sessions')
      .set('Authorization', `Bearer ${teacherAccess}`)
      .send({ groupId, classroomId });
    expect(create.status).toBe(201);
    sessionId = create.body.id;
    sessionSecret = create.body.secret;

    const activate = await request(app)
      .post(`/sessions/${sessionId}/activate`)
      .set('Authorization', `Bearer ${teacherAccess}`);
    expect(activate.status).toBe(200);
    expect(activate.body.state).toBe('ACTIVE');
  });

  it('student submits a valid QR + sound token from inside the geofence', async () => {
    // Reset any pre-existing device binding from prior runs so the test is idempotent.
    const student = await prisma.user.findUnique({
      where: { email: 'maya@university.edu' },
      include: { student: true },
    });
    if (student?.student) {
      await prisma.deviceBinding.deleteMany({ where: { studentId: student.student.id } });
    }

    const payload = currentPayload(sessionSecret, sessionId);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentAccess}`)
      .send({
        sessionId,
        qrPayload: payload.qrPayload,
        soundToken: payload.soundToken,
        deviceFingerprint: 'abcdef1234567890',
        latitude: 33.5138,
        longitude: 36.2765,
      });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PRESENT');
    expect(res.body.verificationScore).toBe(100);
    expect(res.body.geofenceValid).toBe(true);
  });

  it('duplicate submission is rejected', async () => {
    const payload = currentPayload(sessionSecret, sessionId);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentAccess}`)
      .send({
        sessionId,
        qrPayload: payload.qrPayload,
        soundToken: payload.soundToken,
        deviceFingerprint: 'abcdef1234567890',
        latitude: 33.5138,
        longitude: 36.2765,
      });
    expect(res.status).toBe(409);
  });

  it('teacher ends the session and absent students are marked', async () => {
    const res = await request(app)
      .post(`/sessions/${sessionId}/end`)
      .set('Authorization', `Bearer ${teacherAccess}`);
    expect(res.status).toBe(200);
    expect(res.body.state).toBe('ENDED');
    expect(res.body.absentMarked).toBeGreaterThanOrEqual(0);
  });
});
