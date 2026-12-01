// T011 — the SqlDriver port (research R3). The repository talks only to this interface, so the
// app (expo-sqlite) and the tests (node:sqlite) run the same SQL.

export type SqlValue = string | number | null;
export type SqlParams = readonly SqlValue[];

export interface SqlDriver {
  /** Runs one or more statements without parameters (schema, pragmas). */
  exec(sql: string): Promise<void>;
  all<T>(sql: string, params?: SqlParams): Promise<T[]>;
  get<T>(sql: string, params?: SqlParams): Promise<T | null>;
  run(sql: string, params?: SqlParams): Promise<{ changes: number }>;
  /**
   * Runs `fn` in one exclusive transaction. Commits when `fn` resolves, rolls back when it
   * throws. Callers MUST use the `tx` driver inside `fn` (Constitution II).
   */
  transaction<T>(fn: (tx: SqlDriver) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
