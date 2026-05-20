import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import ExcelJS from 'exceljs';
import { buildApp } from '../app.js';
import { prisma } from '../lib/prisma.js';

const app = buildApp();
let adminToken = '';

beforeAll(async () => {
  const res = await request(app).post('/auth/login').send({ email: 'admin@university.edu', password: 'password123' });
  adminToken = res.body.accessToken;
});

afterAll(async () => {
  // Remove students created during import tests
  await prisma.user.deleteMany({ where: { email: { in: ['imp001@test.edu', 'imp002@test.edu', 'imp003@test.edu'] } } }).catch(() => {});
  await prisma.$disconnect();
});

async function makeXlsxBase64(rows: Record<string, string>[]): Promise<string> {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Sheet1');
  sheet.columns = [
    { header: 'universityNumber', key: 'universityNumber' },
    { header: 'fullName', key: 'fullName' },
    { header: 'email', key: 'email' },
    { header: 'password', key: 'password' },
  ];
  rows.forEach((r) => sheet.addRow(r));
  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf).toString('base64');
}

describe('import — preview', () => {
  it('preview with all-valid rows returns validCount = rowCount', async () => {
    const b64 = await makeXlsxBase64([
      { universityNumber: 'IMP001', fullName: 'Import One', email: 'imp001@test.edu', password: 'pass123' },
      { universityNumber: 'IMP002', fullName: 'Import Two', email: 'imp002@test.edu', password: 'pass123' },
    ]);
    const res = await request(app)
      .post('/admin/import/students/preview')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fileBase64: b64 });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.validCount).toBe(2);
    expect(res.body.rows[0].valid).toBe(true);
  });

  it('preview flags row with missing email', async () => {
    const b64 = await makeXlsxBase64([
      { universityNumber: 'IMP001', fullName: 'Import One', email: '', password: 'pass123' },
    ]);
    const res = await request(app)
      .post('/admin/import/students/preview')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fileBase64: b64 });
    expect(res.status).toBe(200);
    expect(res.body.rows[0].valid).toBe(false);
    expect(res.body.rows[0].warnings.length).toBeGreaterThan(0);
  });

  it('preview flags duplicate universityNumber within file', async () => {
    const b64 = await makeXlsxBase64([
      { universityNumber: 'DUP001', fullName: 'First', email: 'dup1@test.edu', password: 'pass123' },
      { universityNumber: 'DUP001', fullName: 'Second', email: 'dup2@test.edu', password: 'pass123' },
    ]);
    const res = await request(app)
      .post('/admin/import/students/preview')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fileBase64: b64 });
    expect(res.status).toBe(200);
    const dupRow = res.body.rows.find((r: { warnings: string[] }) => r.warnings.some((w) => w.includes('Duplicate universityNumber')));
    expect(dupRow).toBeTruthy();
  });

  it('preview flags short password', async () => {
    const b64 = await makeXlsxBase64([
      { universityNumber: 'SHT001', fullName: 'Short', email: 'short@test.edu', password: '123' },
    ]);
    const res = await request(app)
      .post('/admin/import/students/preview')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fileBase64: b64 });
    expect(res.status).toBe(200);
    expect(res.body.rows[0].valid).toBe(false);
  });
});

describe('import — commit', () => {
  it('commit creates students in DB', async () => {
    const rows = [
      { universityNumber: 'IMP001', fullName: 'Import One', email: 'imp001@test.edu', password: 'pass123' },
      { universityNumber: 'IMP002', fullName: 'Import Two', email: 'imp002@test.edu', password: 'pass123' },
    ];
    const res = await request(app)
      .post('/admin/import/students/commit')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ rows });
    expect(res.status).toBe(200);
    expect(res.body.created).toBe(2);
    expect(res.body.skipped).toBe(0);

    const s = await prisma.student.findUnique({ where: { universityNumber: 'IMP001' } });
    expect(s).toBeTruthy();
  });

  it('commit skips rows where universityNumber already exists', async () => {
    const rows = [
      { universityNumber: 'IMP001', fullName: 'Import One', email: 'imp001dup@test.edu', password: 'pass123' },
      { universityNumber: 'IMP003', fullName: 'Import Three', email: 'imp003@test.edu', password: 'pass123' },
    ];
    const res = await request(app)
      .post('/admin/import/students/commit')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ rows });
    expect(res.status).toBe(200);
    expect(res.body.created).toBe(1);
    expect(res.body.skipped).toBe(1);
  });

  it('commit with groupId enrolls students', async () => {
    const group = await prisma.group.findFirst();
    // IMP003 was just created above — should be in DB; enroll via a fresh student
    const rows2 = [
      { universityNumber: 'IMP004', fullName: 'Import Four', email: 'imp004@test.edu', password: 'pass123' },
    ];
    const res = await request(app)
      .post('/admin/import/students/commit')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ rows: rows2, groupId: group!.id });
    expect(res.status).toBe(200);
    expect(res.body.created).toBe(1);

    // Verify enrollment
    const s = await prisma.student.findUnique({ where: { universityNumber: 'IMP004' } });
    if (s) {
      const enroll = await prisma.groupStudent.findFirst({ where: { groupId: group!.id, studentId: s.id } });
      expect(enroll).toBeTruthy();
      // cleanup
      await prisma.user.deleteMany({ where: { id: s.userId } });
    }
  });

  it('commit with invalid groupId returns 400', async () => {
    const res = await request(app)
      .post('/admin/import/students/commit')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ rows: [{ universityNumber: 'X001', fullName: 'X', email: 'x@x.edu', password: 'pass123' }], groupId: 'nonexistent' });
    expect(res.status).toBe(400);
  });
});
