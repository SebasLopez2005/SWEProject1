// T103 — runs the real cloud migrations in PGlite (Postgres in WASM) with a minimal stand-in for
// Supabase's auth schema, so apply_mutation, pull_changes and RLS are tested as SQL (research R22).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = join(__dirname, '..', '..', 'supabase', 'migrations');

const AUTH_STUB = `
create role anon nologin;
create role authenticated nologin;
create schema auth;
grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key, email text);
-- Supabase reads the JWT subject; here it is a session setting set by as().
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
`;

export type Cloud = {
  db: PGlite;
  addUser(id: string, email?: string): Promise<void>;
  /** Runs `fn` as the `authenticated` role with auth.uid() = userId (or anon when null). */
  as<T>(userId: string | null, fn: (db: PGlite) => Promise<T>): Promise<T>;
  close(): Promise<void>;
};

export async function startCloud(): Promise<Cloud> {
  const db = new PGlite();
  await db.exec(AUTH_STUB);
  for (const f of readdirSync(MIGRATIONS).filter((n) => n.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, f), 'utf8'));
  }
  let queue: Promise<unknown> = Promise.resolve();
  const cloud: Cloud = {
    db,
    async addUser(id, email = `${id.slice(0, 8)}@example.test`) {
      await db.query('insert into auth.users (id, email) values ($1, $2)', [id, email]);
    },
    as(userId, fn) {
      // Calls are serialised: PGlite is one connection, and the role is session state.
      const run = queue.then(async () => {
        await db.exec(`set role ${userId ? 'authenticated' : 'anon'}`);
        await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? '']);
        try {
          return await fn(db);
        } finally {
          await db.exec('reset role');
        }
      });
      queue = run.catch(() => undefined);
      return run;
    },
    close: () => db.close(),
  };
  return cloud;
}
