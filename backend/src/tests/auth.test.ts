import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { buildApp } from '../app.js';
import { prisma } from '../lib/prisma.js';

const app = buildApp();
let adminToken = '';

// Extract the sa_refresh cookie from a supertest response.
function getRefreshCookie(headers: { [key: string]: string }): string | undefined {
  const raw = headers['set-cookie'];
  if (!raw) return undefined;
  return raw;
}

beforeAll(async () => {
  const res = await request(app)
    .post('/auth/login')
    .send({ email: 'admin@university.edu', password: 'password123' });
  adminToken = res.body.accessToken;
});
afterAll(() => prisma.$disconnect());

describe('auth', () => {
  it('POST /auth/login — success returns accessToken + user', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'altawel@university.edu',
      password: 'password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.role).toBe('TEACHER');
  });

  it('POST /auth/login — wrong password returns 401', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'altawel@university.edu',
      password: 'wrongpass',
    });
    expect(res.status).toBe(401);
  });

  it('POST /auth/login — unknown email returns 401', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'nobody@nowhere.edu',
      password: 'password123',
    });
    expect(res.status).toBe(401);
  });

  it('POST /auth/login — missing fields returns 400', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'x@x.com' });
    expect(res.status).toBe(400);
  });

  it('POST /auth/refresh — no cookie returns 401', async () => {
    const res = await request(app).post('/auth/refresh');
    expect(res.status).toBe(401);
  });

  it('POST /auth/logout — requires an access token', async () => {
    // Logout now bumps tokenVersion server-side, so it must be authenticated.
    const res = await request(app).post('/auth/logout');
    expect(res.status).toBe(401);
  });

  it('POST /auth/refresh — valid cookie mints a new access token and rotates the cookie', async () => {
    const login = await request(app).post('/auth/login').send({
      email: 'altawel@university.edu',
      password: 'password123',
    });
    expect(login.status).toBe(200);
    const refreshCookie = getRefreshCookie(login.headers);
    expect(refreshCookie).toBeTruthy();

    const res = await request(app)
      .post('/auth/refresh')
      .set('Cookie', refreshCookie!);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    // Rotation: the server sets a fresh refresh cookie on the response.
    expect(getRefreshCookie(res.headers)).toBeTruthy();
  });

  it('POST /auth/refresh — old refresh cookie rejected after password change', async () => {
    // Login as a throwaway teacher to avoid disturbing the seeded password.
    const create = await request(app)
      .post('/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'revoke-test@university.edu', password: 'pass123', fullName: 'Revoke Test', role: 'TEACHER' });
    expect(create.status).toBe(201);
    const userId = create.body.id as string;

    try {
      const login = await request(app).post('/auth/login').send({
        email: 'revoke-test@university.edu',
        password: 'pass123',
      });
      expect(login.status).toBe(200);
      const refreshCookie = getRefreshCookie(login.headers);

      // Change the password → bumps tokenVersion.
      const pwd = await request(app)
        .patch('/auth/profile')
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .send({ currentPassword: 'pass123', newPassword: 'newpass456' });
      expect(pwd.status).toBe(200);

      // The pre-change refresh cookie must now be rejected.
      const refresh = await request(app)
        .post('/auth/refresh')
        .set('Cookie', refreshCookie);
      expect(refresh.status).toBe(401);
    } finally {
      await prisma.user.deleteMany({ where: { id: userId } }).catch(() => {});
    }
  });

  it('GET /health — returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('x-request-id header is present on every response', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-request-id']).toBeTruthy();
  });
});
