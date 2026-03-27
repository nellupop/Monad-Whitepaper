import http from 'http';
import pg from 'pg';
import { Server as SocketIOServer } from 'socket.io';

import { env } from './config.js';
import { createDb } from './db/pg.js';
import { createApp } from './app.js';
import { createContractService } from './services/contractService.js';
import { setupSocket } from './services/socket.js';

async function main() {
  const pool = new pg.Pool({ connectionString: env.DATABASE_URL });
  const db = createDb(pool);

  const contract = createContractService();

  const httpServer = http.createServer();
  const io = new SocketIOServer(httpServer, {
    cors: { origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()), credentials: true }
  });

  const realtime = setupSocket(io);

  const app = createApp({ db, contract, realtime });
  httpServer.removeAllListeners('request');
  httpServer.on('request', app);

  httpServer.listen(env.PORT, () => {
    console.log(`Backend listening on :${env.PORT}`);
  });
}

void main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
