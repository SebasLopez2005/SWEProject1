// T206, T210 — history paging and filters (FR-301, FR-303, SC-301).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';

async function seeded(n: number, sameDateEvery = 0) {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  for (let i = 0; i < n; i++) {
    const day = sameDateEvery ? `2026-11-${String(1 + Math.floor(i / sameDateEvery)).padStart(2, '0')}` : `2026-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`;
    const w = await ctx.repo.startWorkout({ date: day });
    const ex = i % 2 === 0 ? 'ex-bench' : 'ex-squat';
    const e = (await ctx.repo.addEntry(w.id, ex)).entries[0].id;
    await ctx.repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 5 });
    await ctx.repo.finishWorkout(w.id);
  }
  return ctx;
}

describe('history', () => {
  it('pages 100 workouts with shared dates exactly once and in order (SC-301)', async () => {
    const { repo } = await seeded(100, 10);
    const seen: string[] = [];
    let after = null as Parameters<typeof repo.listHistory>[0] extends infer T ? (T extends { after?: infer A } ? A : never) : never;
    for (let guard = 0; guard < 10; guard++) {
      const page = await repo.listHistory({ after });
      seen.push(...page.rows.map((r) => `${r.workoutDate}|${r.id}`));
      if (!page.next) break;
      after = page.next;
    }
    expect(seen).toHaveLength(100);
    expect(new Set(seen).size).toBe(100);
    expect([...seen].sort().reverse()).toEqual(seen);
  });

  it('summarises a row with up to three names and the set count (FR-301)', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    for (const ex of ['ex-bench', 'ex-squat', 'ex-pushup', 'ex-plank', 'ex-incline']) {
      const view = await repo.addEntry(w.id, ex);
      const entry = view.entries[view.entries.length - 1];
      await repo.recordSet(entry.id, null, ex === 'ex-plank' ? { seconds: 30 } : ex === 'ex-pushup' ? { reps: 10 } : { loadTenths: 500, unit: 'kg', reps: 5 });
    }
    await repo.finishWorkout(w.id);
    const [row] = (await repo.listHistory()).rows;
    expect(row.names).toEqual(['Barbell Bench Press - Medium Grip', 'Barbell Squat', 'Pushups']);
    expect(row.moreCount).toBe(2);
    expect(row.doneSets).toBe(5);
  });

  it('filters by date range, by exercise and both; none matching gives no rows (FR-303)', async () => {
    const { repo } = await seeded(10, 1); // Nov 1..10, alternating bench/squat
    expect((await repo.listHistory({ from: '2026-11-03', to: '2026-11-05' })).rows.map((r) => r.workoutDate)).toEqual(['2026-11-05', '2026-11-04', '2026-11-03']);
    expect((await repo.listHistory({ exerciseId: 'ex-bench' })).rows).toHaveLength(5);
    expect((await repo.listHistory({ exerciseId: 'ex-squat', from: '2026-11-01', to: '2026-11-04' })).rows.map((r) => r.workoutDate)).toEqual(['2026-11-04', '2026-11-02']);
    expect((await repo.listHistory({ exerciseId: 'ex-plank' })).rows).toEqual([]);
  });

  it('lists an exercise’s sessions newest first with done sets only (FR-308)', async () => {
    const { repo } = await seeded(6, 1);
    const sessions = await repo.exerciseHistory('ex-bench');
    expect(sessions.map((s) => s.workoutDate)).toEqual(['2026-11-05', '2026-11-03', '2026-11-01']);
    expect(sessions[0].sets.every((s) => s.state === 'done')).toBe(true);
  });
});
