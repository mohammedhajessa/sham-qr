import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@university.edu' },
    update: {},
    create: {
      email: 'admin@university.edu',
      fullName: 'System Admin',
      role: 'ADMIN',
      passwordHash,
    },
  });

  const teacher = await prisma.user.upsert({
    where: { email: 'altawel@university.edu' },
    update: {},
    create: {
      email: 'altawel@university.edu',
      fullName: 'Mohammed Altawel',
      role: 'TEACHER',
      passwordHash,
    },
  });

  // Seeded classroom has geofence enabled (ISU campus approximate coords).
  const classroom = await prisma.classroom.upsert({
    where: { name: 'Lab 204' },
    update: {
      code: 'CS-204',
      building: 'Computer Science Block',
      latitude: 33.5138,
      longitude: 36.2765,
      radiusMeters: 30,
      status: 'ACTIVE',
    },
    create: {
      name: 'Lab 204',
      code: 'CS-204',
      building: 'Computer Science Block',
      capacity: 30,
      status: 'ACTIVE',
      latitude: 33.5138,
      longitude: 36.2765,
      radiusMeters: 30,
    },
  });

  // A second classroom without geofence (e.g. an external lecture hall).
  await prisma.classroom.upsert({
    where: { name: 'Hall A' },
    update: { code: 'HALL-A', building: 'Main Building', status: 'ACTIVE' },
    create: { name: 'Hall A', code: 'HALL-A', building: 'Main Building', capacity: 120, status: 'ACTIVE' },
  });

  const studentSpecs = [
    { fullName: 'Maya Haj Essa',       email: 'maya@university.edu',   universityNumber: 'U202001', level: '3', department: 'Computer Science',    college: 'Engineering' },
    { fullName: 'Razan Shekh Mohammed',email: 'razan@university.edu',  universityNumber: 'U202002', level: '3', department: 'Computer Science',    college: 'Engineering' },
    { fullName: 'Ahmad Al-Noor',        email: 'ahmad@university.edu',  universityNumber: 'U202003', level: '2', department: 'Information Systems', college: 'Engineering' },
    { fullName: 'Lina Haidar',          email: 'lina@university.edu',   universityNumber: 'U202004', level: '4', department: 'Computer Science',    college: 'Engineering' },
    { fullName: 'Omar Khalil',          email: 'omar@university.edu',   universityNumber: 'U202005', level: '1', department: 'Electrical Engineering', college: 'Engineering' },
  ];

  const students = [];
  for (const spec of studentSpecs) {
    const existing = await prisma.user.findUnique({ where: { email: spec.email } });
    if (existing) {
      const s = await prisma.student.findUnique({ where: { userId: existing.id } });
      if (s) {
        students.push(s);
        continue;
      }
    }
    let college = await prisma.college.findUnique({ where: { name: spec.college } });
    if (!college) college = await prisma.college.create({ data: { name: spec.college } });
    
    let department = await prisma.department.findUnique({ where: { collegeId_name: { collegeId: college.id, name: spec.department } } });
    if (!department) department = await prisma.department.create({ data: { collegeId: college.id, name: spec.department } });

    const created = await prisma.student.create({
      data: {
        universityNumber: spec.universityNumber,
        level: spec.level,
        department: { connect: { id: department.id } },
        college: { connect: { id: college.id } },
        user: {
          create: {
            email: spec.email,
            fullName: spec.fullName,
            role: 'STUDENT',
            passwordHash,
          },
        },
      },
    });
    students.push(created);
  }

  let group = await prisma.group.findFirst({
    where: { name: 'CS301 — Software Engineering', teacherId: teacher.id },
  });
  if (!group) {
    group = await prisma.group.create({
      data: {
        name: 'CS301 — Software Engineering',
        teacherId: teacher.id,
      },
    });
  }

  for (const s of students) {
    await prisma.groupStudent.upsert({
      where: { groupId_studentId: { groupId: group.id, studentId: s.id } },
      update: {},
      create: { groupId: group.id, studentId: s.id },
    });
  }

  const courseSeed = await seedCoursesFromXlsx(prisma, {
    collegeName: 'كلية الهندسة',
    departmentName: 'علوم الحاسوب',
  });
  console.log(
    `📚 Courses from Excel: ${courseSeed.total} rows (${courseSeed.created} new, ${courseSeed.updated} updated) — ${courseSeed.filePath}`,
  );

  console.log('✅ Seed complete.');
  console.log('');
  console.log('Accounts created (password for all: password123):');
  console.log(`  admin:   ${admin.email}`);
  console.log(`  teacher: ${teacher.email}`);
  for (const spec of studentSpecs) console.log(`  student: ${spec.email}`);
  console.log('');
  console.log(`Group:     ${group.name} (${group.id})`);
  console.log(`Classroom: ${classroom.name} (${classroom.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
