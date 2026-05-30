import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import mentorRoutes from './routes/mentor';
import groupRoutes from './routes/group';
import sharedRoutes from './routes/shared';

export function createApp() {
  const app = express();

  // ─── Security ──────────────────────────────────────
  app.use(helmet());
  app.use(
    cors({
      origin: config.cors.frontendUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  // ─── Parsing ───────────────────────────────────────
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // ─── Static uploads ────────────────────────────────
  app.use('/uploads', express.static(config.upload.dir));

  // ─── Health check ──────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: config.nodeEnv,
      },
    });
  });

  // ─── Routes ────────────────────────────────────────
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/mentor', mentorRoutes);
  app.use('/api/group', groupRoutes);
  app.use('/api/shared', sharedRoutes);

  // ─── Error handling ────────────────────────────────
  app.use(errorHandler);

  return app;
}
