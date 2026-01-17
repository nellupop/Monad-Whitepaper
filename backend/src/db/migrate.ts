import fs from 'fs/promises';
import path from 'path';
import pg from 'pg';
import { env } from '../config.js';
import { createDb } from './pg.js';

async function ensureMigrationsTable(db: ReturnType<typeof createDb>) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

async function main() {
  const pool = new pg.Pool({ connectionString: env.DATABASE_URL });
  const db = createDb(pool);

  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  const files = (await fs.readdir(migrationsDir))
    .filter((f) => f.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  await ensureMigrationsTable(db);

  const applied = new Set(
    (await db.query<{ id: string }>('SELECT id FROM schema_migrations')).rows.map((r) => r.id)
  );

  for (const file of files) {
    if (applied.has(file)) continue;

    const sql = await fs.readFile(path.join(migrationsDir, file), 'utf-8');
    await db.tx(async (tx) => {
      await tx.query(sql);
      await tx.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
    });

    console.log(`Applied migration ${file}`);
  }

  await pool.end();
}

void main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
