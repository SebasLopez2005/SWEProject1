// A SyncGateway over the real SQL in PGlite, so engine tests can run against Postgres as well as
// the TypeScript fake (research R22). Auth is simulated: sign-up inserts into auth.users.
import { randomUUID } from 'node:crypto';
import type { Cloud } from '../cloud/pgliteHarness';
import { apply, pull } from '../cloud/helpers';
import type { SignUpResult, SyncGateway } from '../../src/sync/gateway';
import { SyncError, type AccountUser, type MutationOp } from '../../src/sync/types';

export class PgliteGateway implements SyncGateway {
  readonly label = 'PGlite';
  private session: AccountUser | null = null;
  private static users = new Map<string, { id: string; password: string }>();
  offline = false;

  constructor(private readonly cloud: Cloud) {}

  private check() {
    if (this.offline) throw new SyncError('network', 'No connection.');
  }
  private user() {
    if (!this.session) throw new SyncError('auth', 'Sign in again.');
    return this.session;
  }

  async signUp(email: string, password: string): Promise<SignUpResult> {
    this.check();
    const id = randomUUID();
    await this.cloud.addUser(id, email);
    PgliteGateway.users.set(email, { id, password });
    this.session = { userId: id, email };
    return this.session;
  }
  async signIn(email: string, password: string): Promise<AccountUser> {
    this.check();
    const u = PgliteGateway.users.get(email);
    if (!u || u.password !== password) throw new SyncError('auth', 'Wrong email or password.');
    this.session = { userId: u.id, email };
    return this.session;
  }
  async currentUser() {
    return this.session;
  }
  async signOut() {
    this.session = null;
  }
  async applyMutation(op: MutationOp) {
    this.check();
    return apply(this.cloud, this.user().userId, op);
  }
  async pullChanges(afterSeq: number, maxRows: number) {
    this.check();
    const changes = await pull(this.cloud, this.user().userId, afterSeq, maxRows);
    return { changes, lastSeq: changes.length ? changes[changes.length - 1].seq : afterSeq };
  }
}
