-- AlterTable
ALTER TABLE "Classroom" ADD COLUMN "latitude" REAL;
ALTER TABLE "Classroom" ADD COLUMN "longitude" REAL;
ALTER TABLE "Classroom" ADD COLUMN "radiusMeters" INTEGER;

-- CreateTable
CREATE TABLE "DeviceBinding" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "deviceFingerprint" TEXT NOT NULL,
    "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resetAt" DATETIME,
    CONSTRAINT "DeviceBinding_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SubmissionNonce" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "window" BIGINT NOT NULL,
    "consumedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT,
    "actorRole" TEXT,
    "action" TEXT NOT NULL,
    "resource" TEXT,
    "metadata" TEXT,
    "requestId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AttendanceRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "qrValid" BOOLEAN NOT NULL,
    "soundValid" BOOLEAN NOT NULL,
    "geofenceValid" BOOLEAN NOT NULL DEFAULT true,
    "verificationScore" INTEGER NOT NULL,
    "deviceFingerprint" TEXT NOT NULL,
    "latitude" REAL,
    "longitude" REAL,
    "distanceMeters" REAL,
    "status" TEXT NOT NULL,
    "reason" TEXT,
    CONSTRAINT "AttendanceRecord_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AttendanceRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AttendanceRecord" ("deviceFingerprint", "id", "qrValid", "reason", "sessionId", "soundValid", "status", "studentId", "submittedAt", "verificationScore") SELECT "deviceFingerprint", "id", "qrValid", "reason", "sessionId", "soundValid", "status", "studentId", "submittedAt", "verificationScore" FROM "AttendanceRecord";
DROP TABLE "AttendanceRecord";
ALTER TABLE "new_AttendanceRecord" RENAME TO "AttendanceRecord";
CREATE INDEX "AttendanceRecord_studentId_idx" ON "AttendanceRecord"("studentId");
CREATE UNIQUE INDEX "AttendanceRecord_sessionId_studentId_key" ON "AttendanceRecord"("sessionId", "studentId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "DeviceBinding_studentId_key" ON "DeviceBinding"("studentId");

-- CreateIndex
CREATE INDEX "DeviceBinding_deviceFingerprint_idx" ON "DeviceBinding"("deviceFingerprint");

-- CreateIndex
CREATE INDEX "SubmissionNonce_consumedAt_idx" ON "SubmissionNonce"("consumedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionNonce_sessionId_studentId_window_key" ON "SubmissionNonce"("sessionId", "studentId", "window");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");
