import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { buildApp } from '../app.js';
import { prisma } from '../lib/prisma.js';

const app = buildApp();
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

  it('POST /auth/logout — succeeds even without refresh cookie', async () => {
    const res = await request(app).post('/auth/logout');
    expect([200, 204]).toContain(res.status);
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
