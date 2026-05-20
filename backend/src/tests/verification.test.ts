import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import { buildApp } from '../app.js';
import { prisma } from '../lib/prisma.js';
import { currentPayload } from '../services/token.js';

const app = buildApp();

let teacherToken = '';
let studentToken = '';
let groupId = '';
let classroomHallId = '';
let classroomLabId = '';
let mayaStudentId = '';

beforeAll(async () => {
  const [tr, sr] = await Promise.all([
    request(app).post('/auth/login').send({ email: 'altawel@university.edu', password: 'password123' }),
    request(app).post('/auth/login').send({ email: 'maya@university.edu', password: 'password123' }),
  ]);
  teacherToken = tr.body.accessToken;
  studentToken = sr.body.accessToken;

  const g = await prisma.group.findFirst();
  groupId = g!.id;
  const lab = await prisma.classroom.findUnique({ where: { name: 'Lab 204' } });
  const hall = await prisma.classroom.findUnique({ where: { name: 'Hall A' } });
  classroomLabId = lab!.id;
  classroomHallId = hall!.id;

  const maya = await prisma.user.findUnique({ where: { email: 'maya@university.edu' }, include: { student: true } });
  mayaStudentId = maya!.student!.id;
});

afterAll(() => prisma.$disconnect());

// Reset maya's device binding + nonces before each test so tests don't bleed into each other.
beforeEach(async () => {
  await Promise.all([
    prisma.submissionNonce.deleteMany({ where: { studentId: mayaStudentId } }),
    prisma.deviceBinding.deleteMany({ where: { studentId: mayaStudentId } }),
  ]);
});

// Clean up any sessions left active after each test.
afterEach(async () => {
  await prisma.session.deleteMany({ where: { state: { in: ['ACTIVE', 'CREATED'] } } });
});

async function createActiveSession(classroomId = classroomLabId) {
  const create = await request(app)
    .post('/sessions')
    .set('Authorization', `Bearer ${teacherToken}`)
    .send({ groupId, classroomId });
  const sessionId = create.body.id as string;
  const secret = create.body.secret as string;
  await request(app)
    .post(`/sessions/${sessionId}/activate`)
    .set('Authorization', `Bearer ${teacherToken}`);
  return { sessionId, secret };
}

describe('verification pipeline', () => {
  it('valid QR+sound from inside geofence → PRESENT, score 100', async () => {
    const { sessionId, secret } = await createActiveSession(classroomLabId);
    const payload = currentPayload(secret, sessionId);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        sessionId,
        qrPayload: payload.qrPayload,
        soundToken: payload.soundToken,
        deviceFingerprint: 'abcdef111111',
        latitude: 33.5138,
        longitude: 36.2765,
      });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PRESENT');
    expect(res.body.verificationScore).toBe(100);
    expect(res.body.geofenceValid).toBe(true);
  });

  it('valid QR+sound outside geofence → FLAGGED, score 80', async () => {
    const { sessionId, secret } = await createActiveSession(classroomLabId);
    const payload = currentPayload(secret, sessionId);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        sessionId,
        qrPayload: payload.qrPayload,
        soundToken: payload.soundToken,
        deviceFingerprint: 'abcdef111111',
        latitude: 34.0,
        longitude: 37.0,
      });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('FLAGGED');
    expect(res.body.verificationScore).toBe(80);
    expect(res.body.geofenceValid).toBe(false);
  });

  it('valid QR without sound token → FLAGGED, score 60', async () => {
    const { sessionId, secret } = await createActiveSession(classroomHallId);
    const payload = currentPayload(secret, sessionId);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        sessionId,
        qrPayload: payload.qrPayload,
        deviceFingerprint: 'abcdef111111',
      });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('FLAGGED');
    expect(res.body.verificationScore).toBe(60);
  });

  it('classroom without geofence → geofenceValid true, score not penalised', async () => {
    const { sessionId, secret } = await createActiveSession(classroomHallId);
    const payload = currentPayload(secret, sessionId);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        sessionId,
        qrPayload: payload.qrPayload,
        soundToken: payload.soundToken,
        deviceFingerprint: 'abcdef111111',
      });
    expect(res.status).toBe(201);
    // No geofence configured → treated as valid
    expect(res.body.geofenceValid).toBe(true);
    expect(res.body.verificationScore).toBe(100);
  });

  it('device mismatch → 403, details.code DEVICE_MISMATCH', async () => {
    // Bind phone-A
    const { sessionId: s1, secret: sec1 } = await createActiveSession(classroomHallId);
    const p1 = currentPayload(sec1, s1);
    const r1 = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: s1, qrPayload: p1.qrPayload, soundToken: p1.soundToken, deviceFingerprint: 'phone-aaa111' });
    expect(r1.status).toBe(201);
    await request(app).post(`/sessions/${s1}/end`).set('Authorization', `Bearer ${teacherToken}`);

    // Reset nonces so next session is clean
    await prisma.submissionNonce.deleteMany({ where: { studentId: mayaStudentId } });

    // Submit from a different device
    const { sessionId: s2, secret: sec2 } = await createActiveSession(classroomHallId);
    const p2 = currentPayload(sec2, s2);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: s2, qrPayload: p2.qrPayload, soundToken: p2.soundToken, deviceFingerprint: 'phone-bbb222' });
    expect(res.status).toBe(403);
    expect(res.body.details?.code).toBe('DEVICE_MISMATCH');
  });

  it('nonce replay → 403, details.code AUTH_REPLAY', async () => {
    const { sessionId, secret } = await createActiveSession(classroomHallId);
    const payload = currentPayload(secret, sessionId);
    const body = { sessionId, qrPayload: payload.qrPayload, soundToken: payload.soundToken, deviceFingerprint: 'abcdef111111' };

    // First submission succeeds
    const r1 = await request(app).post('/attendance/submit').set('Authorization', `Bearer ${studentToken}`).send(body);
    expect(r1.status).toBe(201);

    // Delete the attendance record so the duplicate check won't fire
    await prisma.attendanceRecord.deleteMany({ where: { sessionId } });

    // Same token (same nonce window) → AUTH_REPLAY
    const r2 = await request(app).post('/attendance/submit').set('Authorization', `Bearer ${studentToken}`).send(body);
    expect(r2.status).toBe(403);
    expect(r2.body.details?.code).toBe('AUTH_REPLAY');
  });

  it('invalid QR payload → 400', async () => {
    const { sessionId } = await createActiveSession(classroomHallId);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId, qrPayload: 'bad.data.here', soundToken: '0000000000000000', deviceFingerprint: 'abcdef111111' });
    expect(res.status).toBe(400);
  });

  it('device binding reset allows new device', async () => {
    // Bind phone-C
    const { sessionId: s1, secret: sec1 } = await createActiveSession(classroomHallId);
    const p1 = currentPayload(sec1, s1);
    const r1 = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: s1, qrPayload: p1.qrPayload, soundToken: p1.soundToken, deviceFingerprint: 'phone-ccc333' });
    expect(r1.status).toBe(201);
    await request(app).post(`/sessions/${s1}/end`).set('Authorization', `Bearer ${teacherToken}`);

    // Admin resets the binding
    const adminLogin = await request(app).post('/auth/login').send({ email: 'admin@university.edu', password: 'password123' });
    const adminToken = adminLogin.body.accessToken;
    const resetRes = await request(app)
      .post(`/admin/device-bindings/${mayaStudentId}/reset`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.hadBinding).toBe(true);

    // Nonces from s1 stay, but s2 is a new session with new window
    await prisma.submissionNonce.deleteMany({ where: { studentId: mayaStudentId } });

    // Submit from a new device → should succeed
    const { sessionId: s2, secret: sec2 } = await createActiveSession(classroomHallId);
    const p2 = currentPayload(sec2, s2);
    const res = await request(app)
      .post('/attendance/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: s2, qrPayload: p2.qrPayload, soundToken: p2.soundToken, deviceFingerprint: 'phone-ddd444' });
    expect(res.status).toBe(201);
  });
});
