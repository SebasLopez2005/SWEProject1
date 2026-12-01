// T105 — the only way the phone talks to the cloud (contracts/sync-gateway.md).
import type { AccountUser, MutationOp, MutationResult, RemoteChange } from './types';

export type SignUpResult = AccountUser | { needsConfirmation: true };

export interface SyncGateway {
  /** Shown on the Account screen, e.g. "Supabase" or "Test server (development only)". */
  readonly label: string;
  signUp(email: string, password: string): Promise<SignUpResult>;
  signIn(email: string, password: string): Promise<AccountUser>;
  /** From the stored session; works offline (FR-204). */
  currentUser(): Promise<AccountUser | null>;
  /** Clears the stored session, even offline. */
  signOut(): Promise<void>;
  applyMutation(op: MutationOp): Promise<MutationResult>;
  pullChanges(afterSeq: number, maxRows: number): Promise<{ changes: RemoteChange[]; lastSeq: number }>;
}
