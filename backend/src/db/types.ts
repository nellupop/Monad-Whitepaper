import type { QueryResult } from 'pg';

export interface Db {
  query<T = any>(text: string, params?: any[]): Promise<QueryResult<T>>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}
