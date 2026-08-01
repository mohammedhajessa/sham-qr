-- Catch-up migration: brings the DB from init + verification_layers state
-- to the current Prisma schema. Columns that were added via `prisma db push`
-- during development but never tracked in a migration are added here.
--
-- After this migration, `db:reset` produces a fully-schema-compliant DB.

-- ============================================================
-- User: add lastLoginAt, passwordChangedAt, tokenVersion
-- ============================================================
ALTER TABLE "User" ADD COLUMN "lastLoginAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "passwordChangedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- ============================================================
-- Student: rename studentNo → universityNumber, add level,
-- departmentId, collegeId
-- ============================================================
-- SQLite cannot rename columns in older versions, but Prisma 5 + the bundled
-- SQLite 3.x support it.  If the rename fails under older SQLite, the
-- alternative is a RedefineTables block.  We use the safer approach:
-- create new table, copy, swap.
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Student" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "universityNumber" TEXT NOT NULL,
    "level" TEXT,
    "departmentId" TEXT,
    "collegeId" TEXT,
    CONSTRAINT "Student_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Student_collegeId_fkey" FOREIGN KEY ("collegeId") REFERENCES "College" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Student_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
-- College and Department tables don't exist yet — create them first so the
-- FK references are valid.

-- ============================================================
-- College
-- ============================================================
CREATE TABLE "College" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "College_name_key" ON "College"("name");
CREATE UNIQUE INDEX "College_code_key" ON "College"("code");

-- ============================================================
-- Department
-- ============================================================
CREATE TABLE "Department" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "collegeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Department_collegeId_fkey" FOREIGN KEY ("collegeId") REFERENCES "College" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Department_collegeId_name_key" ON "Department"("collegeId", "name");
CREATE INDEX "Department_collegeId_idx" ON "Department"("collegeId");

-- ============================================================
-- Student (continued — now FK references exist)
-- ============================================================
INSERT INTO "new_Student" ("id", "userId", "universityNumber", "level")
    SELECT "id", "userId", "studentNo", NULL FROM "Student";
DROP TABLE "Student";
ALTER TABLE "new_Student" RENAME TO "Student";
CREATE UNIQUE INDEX "Student_userId_key" ON "Student"("userId");
CREATE UNIQUE INDEX "Student_universityNumber_key" ON "Student"("universityNumber");
CREATE INDEX "Student_collegeId_idx" ON "Student"("collegeId");
CREATE INDEX "Student_departmentId_idx" ON "Student"("departmentId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- ============================================================
-- Classroom: add code, building, status
-- ============================================================
ALTER TABLE "Classroom" ADD COLUMN "code" TEXT;
ALTER TABLE "Classroom" ADD COLUMN "building" TEXT;
ALTER TABLE "Classroom" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'ACTIVE';
CREATE UNIQUE INDEX "Classroom_code_key" ON "Classroom"("code");
CREATE INDEX "Classroom_building_idx" ON "Classroom"("building");
CREATE INDEX "Classroom_status_idx" ON "Classroom"("status");

-- ============================================================
-- Course
-- ============================================================
CREATE TABLE "Course" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "collegeId" TEXT,
    "departmentId" TEXT,
    "creditHours" INTEGER,
    "semester" TEXT,
    "level" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Course_collegeId_fkey" FOREIGN KEY ("collegeId") REFERENCES "College" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Course_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Course_code_key" ON "Course"("code");
CREATE INDEX "Course_collegeId_idx" ON "Course"("collegeId");
CREATE INDEX "Course_departmentId_idx" ON "Course"("departmentId");

-- ============================================================
-- Group: add courseId, groupType, groupNumber, maxStudents
-- ============================================================
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Group" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "courseId" TEXT,
    "teacherId" TEXT NOT NULL,
    "groupType" TEXT,
    "groupNumber" TEXT,
    "maxStudents" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Group_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Group_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Group" ("id", "name", "teacherId", "createdAt")
    SELECT "id", "name", "teacherId", "createdAt" FROM "Group";
DROP TABLE "Group";
ALTER TABLE "new_Group" RENAME TO "Group";
CREATE UNIQUE INDEX "Group_courseId_groupType_groupNumber_key" ON "Group"("courseId", "groupType", "groupNumber");
CREATE INDEX "Group_teacherId_idx" ON "Group"("teacherId");
CREATE INDEX "Group_courseId_idx" ON "Group"("courseId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- ============================================================
-- Schedule
-- ============================================================
CREATE TABLE "Schedule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "dayOfWeek" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    CONSTRAINT "Schedule_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Schedule_groupId_idx" ON "Schedule"("groupId");
