// T055 — rest in the repository (FR-026, FR-027).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';

async function planned(restMode: 'default' | 'custom' | 'off', restSeconds: number | null, setCount = 2) {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg', defaultRestSeconds: 120 });
  const r = await ctx.repo.saveRoutine({ name: 'R', items: [{ exerciseId: 'ex-bench', setCount, targetReps: 8, restMode, restSeconds }] });
  const w = await ctx.repo.startFromRoutine(r.id);
  return { ...ctx, w, entry: w.entries[0] };
}

const lift = { loadTenths: 600, unit: 'kg' as const, reps: 8 };

describe('rest', () => {
  it('starts from the entry rest time when another working set remains', async () => {
    const { repo, clock, entry } = await planned('custom', 90);
    await repo.recordSet(entry.id, entry.sets[0].id, lift);
    const rest = await repo.getRestState();
    expect(rest).toMatchObject({ setId: entry.sets[0].id, deadlineAt: clock.now + 90_000 });
  });

  it('uses the default rest time and does not start after the last working set', async () => {
    const { repo, clock, entry } = await planned('default', null);
    await repo.recordSet(entry.id, entry.sets[0].id, lift);
    expect((await repo.getRestState())?.deadlineAt).toBe(clock.now + 120_000);
    await repo.recordSet(entry.id, entry.sets[1].id, lift);
    expect(await repo.getRestState()).toBeNull();
  });

  it('respects "no automatic rest"', async () => {
    const { repo, entry } = await planned('off', null);
    await repo.recordSet(entry.id, entry.sets[0].id, lift);
    expect(await repo.getRestState()).toBeNull();
  });

  it('keeps only one countdown: a new set replaces it', async () => {
    const { repo, clock, entry } = await planned('custom', 90, 3);
    await repo.recordSet(entry.id, entry.sets[0].id, lift);
    clock.advance(20_000);
    await repo.recordSet(entry.id, entry.sets[1].id, lift);
    expect(await repo.getRestState()).toMatchObject({ setId: entry.sets[1].id, deadlineAt: clock.now + 90_000 });
  });

  it('pause, add 30 s, resume and skip, without writing pending changes', async () => {
    const { repo, clock, entry } = await planned('custom', 90);
    await repo.recordSet(entry.id, entry.sets[0].id, lift);
    const opsBefore = (await repo.pendingOperations()).length;
    clock.advance(10_000);
    await repo.restControl('pause');
    expect(await repo.getRestState()).toMatchObject({ deadlineAt: null, remainingMs: 80_000 });
    await repo.restControl('add30');
    clock.advance(60_000);
    await repo.restControl('resume');
    expect((await repo.getRestState())?.deadlineAt).toBe(clock.now + 110_000);
    await repo.restControl('skip');
    expect(await repo.getRestState()).toBeNull();
    expect((await repo.pendingOperations()).length).toBe(opsBefore);
  });

  it('is cleared when its set is undone, and by finish or discard', async () => {
    const a = await planned('custom', 90, 3);
    await a.repo.recordSet(a.entry.id, a.entry.sets[0].id, lift);
    await a.repo.undoSet(a.entry.sets[0].id);
    expect(await a.repo.getRestState()).toBeNull();

    const b = await planned('custom', 90, 3);
    await b.repo.recordSet(b.entry.id, b.entry.sets[0].id, lift);
    await b.repo.finishWorkout(b.w.id, { confirmSkips: true });
    expect(await b.repo.getRestState()).toBeNull();

    const c = await planned('custom', 90, 3);
    await c.repo.recordSet(c.entry.id, c.entry.sets[0].id, lift);
    await c.repo.discardWorkout(c.w.id);
    expect(await c.repo.getRestState()).toBeNull();
  });

  it('ad hoc workouts start rest after every recorded set (the next set is unknown)', async () => {
    const { repo, clock } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, lift);
    expect((await repo.getRestState())?.deadlineAt).toBe(clock.now + 120_000);
  });
});
