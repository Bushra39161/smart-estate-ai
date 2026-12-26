import 'dotenv/config';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { DB_PATH, UPLOADS_DIR, initDatabase } from './server/db';
import apiRouter from './server/routes';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function bootstrap() {
  initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors((req, cb) => {
      const origin = req.headers.origin;
      if (!origin) {
        cb(null, { origin: true, credentials: false });
        return;
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        cb(null, { origin: true, credentials: false });
        return;
      }
      try {
        const parsed = new URL(normalizedOrigin);
        // Allow same-host requests (frontend served from this same Express server)
        const requestHost = req.get('host');
        if (requestHost && parsed.host === requestHost) {
          cb(null, { origin: true, credentials: false });
          return;
        }
        // In local development only, allow localhost / 127.0.0.1
        if (
          !IS_PROD &&
          (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
          (parsed.protocol === 'http:' || parsed.protocol === 'https:')
        ) {
          cb(null, { origin: true, credentials: false });
          return;
        }
      } catch {
        // Reject malformed origins
      }
      cb(null, { origin: false });
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Serve validated local uploads strictly from UPLOADS_DIR
  app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: true, dotfiles: 'deny' }));

  // Mount RESTful API routes
  app.use('/api', apiRouter);

  // API error handler (multer / JSON errors)
  app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api')) {
      res.status(400).json({ error: err.message || 'Bad request.' });
      return;
    }
    next(err);
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Estate AI server running on http://localhost:${PORT} (SQLite: ${DB_PATH})`);
  });
}

bootstrap().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
