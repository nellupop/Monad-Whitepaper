import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';

import { env } from './config.js';
import type { Db } from './db/types.js';
import type { ContractService } from './services/contractService.js';
import type { Realtime } from './services/realtime.js';

import { errorHandler } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { auctionsRouter } from './routes/auctions.js';
import { bidsRouter } from './routes/bids.js';
import { usersRouter } from './routes/users.js';
import { watchlistRouter } from './routes/watchlist.js';
import { notificationsRouter } from './routes/notifications.js';
import { adminRouter } from './routes/admin.js';
import { uploadsRouter } from './routes/uploads.js';

export type AppDeps = {
  db: Db;
  contract: ContractService;
  realtime: Realtime;
};

export function createApp(deps: AppDeps) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 240,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.get('/health', (_req, res) => res.json({ ok: true }));

  const uploadsPath = path.resolve(process.cwd(), env.UPLOAD_DIR);
  app.use('/uploads', express.static(uploadsPath));

  app.use('/api/auth', authRouter(deps));
  app.use('/api/auctions', auctionsRouter(deps));
  app.use('/api/bids', bidsRouter(deps));
  app.use('/api/users', usersRouter(deps));
  app.use('/api/watchlist', watchlistRouter(deps));
  app.use('/api/notifications', notificationsRouter(deps));
  app.use('/api/admin', adminRouter(deps));
  app.use('/api/uploads', uploadsRouter(deps));

  app.use(errorHandler);

  return app;
}
