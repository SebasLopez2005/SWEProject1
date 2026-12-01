// T116 — the production SyncGateway on Supabase (research R14, R21). Only the public project URL
// and publishable key are read, from build configuration (FR-219).
import 'expo-sqlite/localStorage/install';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import type { SignUpResult, SyncGateway } from './gateway';
import { SyncError, type AccountUser, type MutationOp, type MutationResult, type RemoteChange } from './types';

export function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || url.includes('your-project-ref') || key.includes('replace_me')) return null;
  return { url, key };
}

type ErrorLike = { message?: string; code?: string; status?: number; name?: string } | null | undefined;

/** Research R21: network vs expired/invalid credentials vs everything else. */
export function classify(e: ErrorLike, fallback = 'The server had a problem. Will retry.'): SyncError {
  const msg = e?.message ?? '';
  const network =
    e?.name === 'AuthRetryableFetchError' || /network request failed|failed to fetch|fetch failed|timed? ?out|offline/i.test(msg) || e?.status === 0;
  if (network) return new SyncError('network', 'No connection. Your changes are saved on this phone.');
  const auth = e?.status === 401 || e?.code === 'PGRST301' || e?.code === '28000' || /jwt|not_authenticated|refresh token/i.test(msg);
  if (auth) return new SyncError('auth', 'Your session expired. Sign in again to keep uploading.');
  return new SyncError('server', fallback);
}

function authMessage(e: ErrorLike): SyncError {
  const msg = (e?.message ?? '').toLowerCase();
  if (e?.name === 'AuthRetryableFetchError' || /network|fetch/.test(msg)) return new SyncError('network', 'A connection is needed to sign in for the first time.');
  if (msg.includes('invalid login')) return new SyncError('auth', 'Wrong email or password.');
  if (msg.includes('already registered') || msg.includes('already exists')) return new SyncError('auth', 'That email already has an account. Sign in instead.');
  if (msg.includes('password')) return new SyncError('auth', e?.message ?? 'Choose a stronger password.');
  if (msg.includes('email not confirmed')) return new SyncError('auth', 'Check your email to confirm the account, then sign in.');
  return new SyncError('auth', e?.message ?? 'Could not sign in.');
}

export class SupabaseGateway implements SyncGateway {
  readonly label = 'Supabase';
  private readonly client: SupabaseClient;

  constructor(cfg: { url: string; key: string }) {
    this.client = createClient(cfg.url, cfg.key, {
      auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });
    // Refresh tokens only while the app is in the foreground (Expo's Supabase guide).
    AppState.addEventListener('change', (state) => {
      if (state === 'active') void this.client.auth.startAutoRefresh();
      else void this.client.auth.stopAutoRefresh();
    });
  }

  private user(u: { id: string; email?: string } | null | undefined): AccountUser | null {
    return u ? { userId: u.id, email: u.email ?? '' } : null;
  }

  async signUp(email: string, password: string): Promise<SignUpResult> {
    const { data, error } = await this.client.auth.signUp({ email, password });
    if (error) throw authMessage(error);
    if (!data.session) return { needsConfirmation: true };
    return this.user(data.user) as AccountUser;
  }

  async signIn(email: string, password: string): Promise<AccountUser> {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw authMessage(error);
    return this.user(data.user) as AccountUser;
  }

  async currentUser(): Promise<AccountUser | null> {
    // getSession reads local storage, so a known account opens offline (FR-204).
    const { data } = await this.client.auth.getSession();
    return this.user(data.session?.user);
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut({ scope: 'local' }).catch(() => undefined);
  }

  async applyMutation(op: MutationOp): Promise<MutationResult> {
    try {
      const { data, error } = await this.client.rpc('apply_mutation', { op });
      if (error) throw classify(error);
      return data as MutationResult;
    } catch (e) {
      throw e instanceof SyncError ? e : classify(e as ErrorLike);
    }
  }

  async pullChanges(afterSeq: number, maxRows: number) {
    try {
      const { data, error } = await this.client.rpc('pull_changes', { after_seq: afterSeq, max_rows: maxRows });
      if (error) throw classify(error);
      const changes = ((data ?? []) as { seq: number; aggregate_type: string; aggregate_id: string; revision: number; deleted: boolean; payload: Record<string, unknown> | null }[]).map(
        (r): RemoteChange => ({
          seq: Number(r.seq),
          aggregateType: r.aggregate_type as RemoteChange['aggregateType'],
          aggregateId: r.aggregate_id,
          revision: r.revision,
          deleted: r.deleted,
          payload: r.payload,
        }),
      );
      return { changes, lastSeq: changes.length ? changes[changes.length - 1].seq : afterSeq };
    } catch (e) {
      throw e instanceof SyncError ? e : classify(e as ErrorLike);
    }
  }
}
