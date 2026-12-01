// T073 — the development seed is gated and produces 30 finished workouts for SC-003.
import { describe, expect, it } from 'vitest';
import { seedFinishedWorkouts } from '../../src/data/devSeed';
import { openRepo } from '../helpers';

describe('development seed', () => {
  it('refuses to run unless explicitly allowed', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    await expect(seedFinishedWorkouts(repo, { allow: false })).rejects.toThrow(/development/);
  });

  it('adds 30 finished workouts on the 30 days before today, none active', async () => {
    const { repo, driver, clock } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const now = new Date(clock.now);
    expect(await seedFinishedWorkouts(repo, { allow: true, now })).toBe(30);
    const rows = await driver.all<{ n: number; first: string; last: string }>(
      "SELECT COUNT(*) AS n, MIN(workout_date) AS first, MAX(workout_date) AS last FROM workout WHERE state = 'finished'",
    );
    expect(rows[0]).toEqual({ n: 30, first: '2026-10-31', last: '2026-11-29' });
    expect(await repo.getActiveWorkout()).toBeNull();
    const prev = await repo.previousPerformance("ex-bench");
    expect(prev?.date).toBe('2026-11-29');
  });

  it('will not run over an unfinished workout', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    await repo.startWorkout();
    await expect(seedFinishedWorkouts(repo, { allow: true })).rejects.toThrow(/unfinished/);
  });
});
