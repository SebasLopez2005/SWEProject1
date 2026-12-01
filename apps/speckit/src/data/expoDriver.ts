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
  const transaction: SqlDriver['transaction'] = async (fn) => {
    let result: Awaited<ReturnType<typeof fn>> | undefined;
    await db.withExclusiveTransactionAsync(async (txn) => {
      const nested: SqlDriver['transaction'] = () => {
        throw new Error('Nested transactions are not supported');
      };
      result = await fn(wrap(txn, nested, close));
    });
    return result as Awaited<ReturnType<typeof fn>>;
  };
  return wrap(db, transaction, close);
}
