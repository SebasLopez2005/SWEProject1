// T107 — an in-memory SyncGateway with the same rules as supabase/migrations/*_p2_sync.sql
// (contracts/sync-gateway.md rules 1–7). Used by tests and, only in development builds, as a
// "test server" so sync can be demonstrated without a cloud project (FR-220, research R22).
import type { SignUpResult, SyncGateway } from './gateway';
import { SYNC_TYPES, SyncError, type AccountUser, type MutationOp, type MutationResult, type RemoteChange } from './types';

type Row = { revision: number; payload: Record<string, unknown>; deleted: boolean };
type Change = RemoteChange & { ownerId: string };

/** Stable JSON so the same operation hashes the same whatever the key order. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v as object)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v);
}

function todayIn(timezone: string, now: number): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return new Date(now).toISOString().slice(0, 10);
  }
}

export class FakeServer {
  readonly users = new Map<string, { id: string; password: string }>();
  readonly records = new Map<string, Row>();
  readonly receipts = new Map<string, { hash: string; result: MutationResult }>();
  readonly changes: Change[] = [];
  private seq = 0;
  private idSeq = 0;
  now: () => number = () => Date.now();

  /** Random v4-shaped ids, so a reset server never reissues an id a phone already holds data for. */
  newUserId(): string {
    this.idSeq += 1;
    const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    return `${hex(8)}-${hex(4)}-4${hex(3)}-8${hex(3)}-${hex(12)}`;
  }

  key(owner: string, type: string, id: string) {
    return `${owner}|${type}|${id}`;
  }

  apply(uid: string, op: MutationOp): MutationResult {
    const rkey = `${uid}|${op.operationId}`;
    const { operationId: _id, ...rest } = op;
    const hash = canonical(rest);
    const prior = this.receipts.get(rkey);
    if (prior) {
      if (prior.hash !== hash) return { status: 'rejected', reason: 'operation_reused' };
      return prior.result.status === 'applied' ? { ...prior.result, status: 'duplicate' } : prior.result;
    }
    const body = op.payload;
    const deleted = body?.deleted === true;
    let result: MutationResult;
    if (!SYNC_TYPES.includes(op.aggregateType)) result = { status: 'rejected', reason: 'unknown_type' };
    else if (op.schemaVersion !== 1) result = { status: 'rejected', reason: 'unsupported_schema' };
    else if (!body || typeof body !== 'object' || Array.isArray(body) || !op.aggregateId) result = { status: 'rejected', reason: 'invalid_payload' };
    else if (op.aggregateType === 'workout' && !deleted && typeof body.workoutDate === 'string' && body.workoutDate > todayIn(op.timezone, this.now())) {
      result = { status: 'rejected', reason: 'future_date' };
    } else {
      const k = this.key(uid, op.aggregateType, op.aggregateId);
      const cur = this.records.get(k);
      const curRev = cur?.revision ?? 0;
      const otherActive =
        op.aggregateType === 'workout' &&
        !deleted &&
        body.state === 'active' &&
        [...this.records.entries()].some(
          ([key, r]) => key.startsWith(`${uid}|workout|`) && key !== k && !r.deleted && r.payload.state === 'active',
        );
      if (op.baseRevision !== curRev) {
        result = { status: 'conflict', kind: 'revision', revision: curRev, payload: cur?.payload ?? null, deleted: cur?.deleted ?? false };
      } else if (otherActive) {
        result = { status: 'conflict', kind: 'active', revision: curRev, payload: cur?.payload ?? null, deleted: cur?.deleted ?? false };
      } else {
        const revision = curRev + 1;
        this.records.set(k, { revision, payload: body, deleted });
        this.seq += 1;
        this.changes.push({
          seq: this.seq,
          ownerId: uid,
          aggregateType: op.aggregateType,
          aggregateId: op.aggregateId,
          revision,
          deleted,
          payload: deleted ? null : body,
        });
        result = { status: 'applied', revision };
      }
    }
    this.receipts.set(rkey, { hash, result });
    return result;
  }

  /** Development and test control: write as if another phone of `uid` changed the record. */
  changeOnAnotherPhone(uid: string, type: MutationOp['aggregateType'], id: string, payload: Record<string, unknown>) {
    const cur = this.records.get(this.key(uid, type, id));
    return this.apply(uid, {
      operationId: `other-${this.seq + 1}-${Math.random()}`,
      ownerId: uid,
      aggregateType: type,
      aggregateId: id,
      baseRevision: cur?.revision ?? 0,
      schemaVersion: 1,
      timezone: 'UTC',
      createdAt: this.now(),
      payload,
    });
  }
}

/**
 * One phone's connection to a FakeServer. Several gateways can share a server to simulate two
 * phones of the same account.
 */
export class FakeGateway implements SyncGateway {
  readonly label: string;
  private session: AccountUser | null = null;
  private sessionValid = true;
  /** Test controls. */
  offline = false;
  failNextRequests = 0;
  loseNextAck = 0;

  constructor(
    readonly server: FakeServer = new FakeServer(),
    label = 'Test server (development only)',
  ) {
    this.label = label;
  }

  private check() {
    if (this.offline) throw new SyncError('network', 'No connection.');
    if (this.failNextRequests > 0) {
      this.failNextRequests -= 1;
      throw new SyncError('server', 'The server had a problem. Will retry.');
    }
  }

  private requireUser(): AccountUser {
    if (!this.session) throw new SyncError('auth', 'Sign in again to keep uploading.');
    if (!this.sessionValid) throw new SyncError('auth', 'Your session expired. Sign in again to keep uploading.');
    return this.session;
  }

  expireSession() {
    this.sessionValid = false;
  }

  async signUp(email: string, password: string): Promise<SignUpResult> {
    this.check();
    const key = email.trim().toLowerCase();
    if (this.server.users.has(key)) throw new SyncError('auth', 'That email already has an account. Sign in instead.');
    if (password.length < 8) throw new SyncError('auth', 'Use at least 8 characters for the password.');
    const id = this.server.newUserId();
    this.server.users.set(key, { id, password });
    this.session = { userId: id, email: key };
    this.sessionValid = true;
    return this.session;
  }

  async signIn(email: string, password: string): Promise<AccountUser> {
    this.check();
    const key = email.trim().toLowerCase();
    const u = this.server.users.get(key);
    if (!u || u.password !== password) throw new SyncError('auth', 'Wrong email or password.');
    this.session = { userId: u.id, email: key };
    this.sessionValid = true;
    return this.session;
  }

  async currentUser(): Promise<AccountUser | null> {
    return this.session;
  }

  async signOut(): Promise<void> {
    this.session = null;
  }

  async applyMutation(op: MutationOp): Promise<MutationResult> {
    this.check();
    const u = this.requireUser();
    const result = this.server.apply(u.userId, JSON.parse(JSON.stringify(op)) as MutationOp);
    if (this.loseNextAck > 0) {
      this.loseNextAck -= 1;
      throw new SyncError('network', 'The connection dropped before the reply arrived.');
    }
    return result;
  }

  async pullChanges(afterSeq: number, maxRows: number) {
    this.check();
    const u = this.requireUser();
    const changes = this.server.changes
      .filter((c) => c.ownerId === u.userId && c.seq > afterSeq)
      .slice(0, maxRows)
      .map(({ ownerId: _o, ...c }) => JSON.parse(JSON.stringify(c)) as RemoteChange);
    return { changes, lastSeq: changes.length ? changes[changes.length - 1].seq : afterSeq };
  }
}
