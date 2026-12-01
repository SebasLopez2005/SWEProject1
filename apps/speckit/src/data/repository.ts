// T021 — repository core (contracts/repository.md). The only module that writes the database.
// Every mutation: one transaction that writes the aggregate and one outbox row, then emits the
// scopes it touched (Constitution II, FR-012, FR-013). Later phases add workout and routine
// methods to this class.
import type { ChangeScope } from '../state/changes';
import { validateDefaultRest } from '../domain/validation';
import type { Settings, TextScale, Unit } from '../domain/types';
import { seedCatalog, type CatalogFile } from './catalog';
import type { SqlDriver } from './driver';
import { appendOperation, listOperations, type OutboxOperation } from './outbox';
import { migrate } from './schema';

export type RepositoryErrorCode =
  | 'VALIDATION'
  | 'ACTIVE_EXISTS'
  | 'NOTHING_RECORDED'
  | 'NEEDS_CONFIRMATION'
  | 'DUPLICATE_NAME'
  | 'NOT_FOUND'
  | 'STORAGE';

export class RepositoryError extends Error {
  constructor(
    public readonly code: RepositoryErrorCode,
    message: string,
    public readonly field?: string,
    public readonly detail?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}

export type RepositoryDeps = {
  now: () => number;
  uuid: () => string;
  timezone: () => string;
  emit: (scopes: ChangeScope[]) => void;
};

const TEXT_SCALES: readonly TextScale[] = [100, 125, 150, 175, 200];

type SettingsRow = { unit: Unit | null; show_equivalent: number; text_scale: number; default_rest_s: number };

export class Repository {
  private constructor(
    protected readonly db: SqlDriver,
    protected readonly deps: RepositoryDeps,
    readonly ownerId: string,
  ) {}

  /** Opens the database: migrate, seed the catalog if its revision changed, read the owner. */
  static async open(db: SqlDriver, deps: RepositoryDeps, catalog: CatalogFile): Promise<Repository> {
    await migrate(db);
    await seedCatalog(db, catalog);
    const profile = await db.get<{ owner_id: string }>('SELECT owner_id FROM profile');
    if (!profile) throw new RepositoryError('NOT_FOUND', 'Profile missing after migration.');
    return new Repository(db, deps, profile.owner_id);
  }

  /**
   * Runs a mutation in one transaction. A storage failure becomes `STORAGE` so the caller keeps
   * the user's values (FR-012); domain errors pass through unchanged.
   */
  protected async mutate<T>(scopes: ChangeScope[], fn: (tx: SqlDriver) => Promise<T>): Promise<T> {
    let result: T;
    try {
      result = await this.db.transaction(fn);
    } catch (e) {
      if (e instanceof RepositoryError) throw e;
      throw new RepositoryError('STORAGE', 'Not saved. Your values are still here; try again.', undefined, {
        cause: e instanceof Error ? e.message : String(e),
      });
    }
    this.deps.emit(scopes);
    return result;
  }

  async getSettings(): Promise<Settings> {
    const r = await this.db.get<SettingsRow>('SELECT * FROM settings WHERE owner_id = ?', [this.ownerId]);
    if (!r) throw new RepositoryError('NOT_FOUND', 'Settings missing.');
    return {
      unit: r.unit,
      showEquivalent: r.show_equivalent === 1,
      textScale: r.text_scale as TextScale,
      defaultRestSeconds: r.default_rest_s,
    };
  }

  /** FR-026, FR-028, FR-030, FR-032. The unit must be chosen before other settings change. */
  async updateSettings(patch: Partial<Settings>): Promise<Settings> {
    const next = { ...(await this.getSettings()), ...patch };
    if (!next.unit) throw new RepositoryError('VALIDATION', 'Choose kg or lb first.', 'unit');
    if (next.unit !== 'kg' && next.unit !== 'lb') throw new RepositoryError('VALIDATION', 'Choose kg or lb.', 'unit');
    if (!TEXT_SCALES.includes(next.textScale)) {
      throw new RepositoryError('VALIDATION', 'Text size must be 100, 125, 150, 175 or 200 %.', 'textScale');
    }
    const rest = validateDefaultRest(next.defaultRestSeconds);
    if (!rest.ok) throw new RepositoryError('VALIDATION', rest.message, rest.field);

    await this.mutate(['settings'], async (tx) => {
      await tx.run(
        'UPDATE settings SET unit = ?, show_equivalent = ?, text_scale = ?, default_rest_s = ? WHERE owner_id = ?',
        [next.unit, next.showEquivalent ? 1 : 0, next.textScale, next.defaultRestSeconds, this.ownerId],
      );
      await appendOperation(tx, this.deps, {
        ownerId: this.ownerId,
        aggregateType: 'settings',
        aggregateId: this.ownerId,
        baseRevision: 0,
        payload: {
          unit: next.unit,
          showEquivalent: next.showEquivalent,
          textScale: next.textScale,
          defaultRestSeconds: next.defaultRestSeconds,
        },
      });
    });
    return next;
  }

  /** Pending changes waiting for the P2 uploader, oldest first. */
  pendingOperations(): Promise<OutboxOperation[]> {
    return listOperations(this.db, this.ownerId);
  }
}
