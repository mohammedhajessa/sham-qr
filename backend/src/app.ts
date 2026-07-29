import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './lib/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { requestId } from './middleware/requestId.js';
import { auditAdmin } from './middleware/audit.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import adminStatsRoutes from './routes/adminStats.js';
import sessionRoutes from './routes/sessions.js';
import attendanceRoutes from './routes/attendance.js';
import studentRoutes from './routes/student.js';
import teacherRoutes from './routes/teacher.js';
import adminCollegesRoutes from './routes/adminColleges.js';

export function buildApp() {
  const app = express();

  app.use(requestId);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
      exposedHeaders: ['x-request-id'],
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/auth', authRoutes);
  app.use('/admin', auditAdmin, adminStatsRoutes);
  app.use('/admin', auditAdmin, adminRoutes);
  app.use('/admin', auditAdmin, adminCollegesRoutes);
  app.use('/sessions', sessionRoutes);
  app.use('/attendance', attendanceRoutes);
  app.use('/me', studentRoutes);
  app.use('/teacher', teacherRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
