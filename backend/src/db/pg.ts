import type { Pool, PoolClient, QueryResult } from 'pg';
import type { Db } from './types.js';

function wrapClient(client: PoolClient): Db {
  return {
    query: (text: string, params?: any[]): Promise<QueryResult<any>> => client.query(text, params),
    tx: async <T>(fn: (db: Db) => Promise<T>): Promise<T> => {
      await client.query('BEGIN');
      try {
        const result = await fn(wrapClient(client));
        await client.query('COMMIT');
        return result;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      }
    }
  };
}

export function createDb(pool: Pool): Db {
  return {
    query: (text: string, params?: any[]) => pool.query(text, params),
    tx: async <T>(fn: (db: Db) => Promise<T>): Promise<T> => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrapClient(client));
        await client.query('COMMIT');
        return result;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    }
  };
}
