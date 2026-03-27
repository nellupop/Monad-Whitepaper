import fs from 'fs/promises';
import path from 'path';
import request from 'supertest';
import { newDb } from 'pg-mem';

import { createDb } from '../src/db/pg.js';
import { createApp } from '../src/app.js';
import { noopRealtime } from '../src/services/realtime.js';

const contractStub = {
  createAuction: async () => ({}),
  placeBid: async () => ({}),
  settleAuction: async () => ({}),
  withdrawFunds: async () => ({})
};

async function createTestApp() {
  const mem = newDb({ autoCreateForeignKeyIndices: true });

  const migrationSqlPath = path.resolve(process.cwd(), 'migrations', '001_init.sql');
  const raw = await fs.readFile(migrationSqlPath, 'utf-8');
  const sql = raw.replace(/CREATE EXTENSION[^;]+;/g, '');
  mem.public.none(sql);

  const adapter = mem.adapters.createPg();
  const pool = new adapter.Pool();
  const db = createDb(pool as any);

  const app = createApp({ db, contract: contractStub as any, realtime: noopRealtime });
  return { app, pool };
}

describe('app', () => {
  it('GET /health', async () => {
    const { app, pool } = await createTestApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    await pool.end();
  });

  it('can issue nonce', async () => {
    const { app, pool } = await createTestApp();
    const res = await request(app).get('/api/auth/nonce').query({ address: '0x0000000000000000000000000000000000000001' });
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('Arc Auction Platform Sign-In');
    await pool.end();
  });
});
