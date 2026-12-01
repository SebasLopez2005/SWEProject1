// T012 — expo-sqlite adapter (research R2): WAL, foreign keys, exclusive transactions.
import * as SQLite from 'expo-sqlite';
import type { SqlDriver, SqlParams } from './driver';

type Executor = Pick<SQLite.SQLiteDatabase, 'execAsync' | 'getAllAsync' | 'getFirstAsync' | 'runAsync'>;

function wrap(db: Executor, transaction: SqlDriver['transaction'], close: SqlDriver['close']): SqlDriver {
  return {
    exec: (sql) => db.execAsync(sql),
    all: <T>(sql: string, params: SqlParams = []) => db.getAllAsync<T>(sql, params as SQLite.SQLiteBindParams),
    get: <T>(sql: string, params: SqlParams = []) => db.getFirstAsync<T>(sql, params as SQLite.SQLiteBindParams),
    run: async (sql, params = []) => {
      const r = await db.runAsync(sql, params as SQLite.SQLiteBindParams);
      return { changes: r.changes };
    },
    transaction,
    close,
  };
}

export async function openExpoDriver(name = 'fitness-log.db'): Promise<SqlDriver> {
  const db = await SQLite.openDatabaseAsync(name);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const close = () => db.closeAsync();
  // Each transaction runs on its own connection (as withExclusiveTransactionAsync does), but
  // PRAGMA foreign_keys is per connection and ignored inside a transaction, so it is set here
  // before BEGIN. Without it, ON DELETE CASCADE never ran inside transactions (found in P2, T127).
  const transaction: SqlDriver['transaction'] = async (fn) => {
    const conn = await SQLite.openDatabaseAsync(name, { useNewConnection: true });
    const nested: SqlDriver['transaction'] = () => {
      throw new Error('Nested transactions are not supported');
    };
    try {
      await conn.execAsync('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
      await conn.execAsync('BEGIN IMMEDIATE');
      try {
        const result = await fn(wrap(conn, nested, close));
        await conn.execAsync('COMMIT');
        return result;
      } catch (e) {
        try {
          await conn.execAsync('ROLLBACK');
        } catch {
          // Already rolled back by SQLite; keep the original error.
        }
        throw e;
      }
    } finally {
      await conn.closeAsync();
    }
  };
  return wrap(db, transaction, close);
}
