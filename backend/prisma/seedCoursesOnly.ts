/// <reference types="node" />
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding demo courses only...');

  const college = await prisma.college.upsert({
    where: { name: 'Engineering' },
    update: {},
    create: { name: 'Engineering', code: 'ENG' },
  });
  const department = await prisma.department.upsert({
    where: { collegeId_name: { collegeId: college.id, name: 'Computer Science' } },
    update: {},
    create: {
      collegeId: college.id,
      name: 'Computer Science',
      code: 'CS',
    },
  });

  const courses = [
    { code: 'CS301', name: 'Software Engineering', level: '3', semester: '1', creditHours: 3 },
    { code: 'CS302', name: 'Database Systems', level: '3', semester: '1', creditHours: 3 },
    { code: 'CS210', name: 'Data Structures', level: '2', semester: '2', creditHours: 3 },
    { code: 'CS401', name: 'Information Security', level: '4', semester: '2', creditHours: 3 },
    { code: 'IS205', name: 'Systems Analysis and Design', level: '2', semester: '2', creditHours: 3 },
  ];

  let created = 0;
  let updated = 0;
  for (const course of courses) {
    const existing = await prisma.course.findUnique({ where: { code: course.code } });
    await prisma.course.upsert({
      where: { code: course.code },
      update: {
        ...course,
        collegeId: college.id,
        departmentId: department.id,
      },
      create: {
        ...course,
        collegeId: college.id,
        departmentId: department.id,
      },
    });
    if (existing) updated += 1;
    else created += 1;
  }

  console.log(`✅ Courses ready (${created} created, ${updated} updated).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
