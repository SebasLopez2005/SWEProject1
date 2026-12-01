// T013 — node:sqlite adapter for tests (research R3). Same SqlDriver contract as the app.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SqlDriver, SqlParams } from '../src/data/driver';

export function createNodeDriver(path = ':memory:'): SqlDriver & { failNextWrite(): void } {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  let inTx = false;
  let failWrites = 0;

  const args = (params: SqlParams) => params as SQLInputValue[];
  const driver: SqlDriver & { failNextWrite(): void } = {
    async exec(sql) {
      db.exec(sql);
    },
    async all<T>(sql: string, params: SqlParams = []) {
      return db.prepare(sql).all(...args(params)) as T[];
    },
    async get<T>(sql: string, params: SqlParams = []) {
      return (db.prepare(sql).get(...args(params)) as T | undefined) ?? null;
    },
    async run(sql, params = []) {
      if (failWrites > 0 && /^\s*(INSERT|UPDATE|DELETE)/i.test(sql)) {
        failWrites -= 1;
        throw new Error('Simulated storage failure (disk full)');
      }
      const r = db.prepare(sql).run(...args(params));
      return { changes: Number(r.changes) };
    },
    async transaction(fn) {
      if (inTx) throw new Error('Nested transactions are not supported');
      inTx = true;
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn(driver);
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      } finally {
        inTx = false;
      }
    },
    async close() {
      db.close();
    },
    /** Test hook: the next INSERT/UPDATE/DELETE throws, as a full disk would (FR-012). */
    failNextWrite() {
      failWrites += 1;
    },
  };
  return driver;
}
