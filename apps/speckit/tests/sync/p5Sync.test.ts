// T404 — goals, bodyweight and the new settings fields reach a second phone (FR-505); custom
// exercises created before sign-in are claimed by the account (defect found in P5).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { makePhone } from './phone';

describe('P5 sync', () => {
  it('syncs goals, bodyweight, the target and reminders, and deletions', async () => {
    const server = new FakeServer();
    const a = await makePhone(server, { prefix: 'a' });
    const b = await makePhone(server, { prefix: 'b' });
    await a.signUp('p5@example.test');
    await b.signIn('p5@example.test');
    const g = await a.repo.saveGoal({ exerciseId: 'ex-bench', targetLoadTenths: 1000, targetUnit: 'kg', minReps: 5, deadline: null });
    const bw = await a.repo.saveBodyweight({ date: '2026-11-20', loadTenths: 800, unit: 'kg' });
    await a.repo.updateSettings({ bodyweightTarget: { loadTenths: 780, unit: 'kg', date: null }, reminders: { enabled: true, weekdays: [2], time: '07:00' }, restAlert: true });
    await a.sync();
    await b.sync();
    expect((await b.repo.listGoals()).map((x) => x.id)).toEqual([g]);
    expect((await b.repo.listBodyweight()).map((x) => x.id)).toEqual([bw]);
    expect(await b.repo.getSettings()).toMatchObject({ bodyweightTarget: { loadTenths: 780 }, reminders: { enabled: true, weekdays: [2], time: '07:00' }, restAlert: true });
    await a.repo.deleteGoal(g);
    await a.repo.deleteBodyweight(bw);
    await a.sync();
    await b.sync();
    expect(await b.repo.listGoals()).toEqual([]);
    expect(await b.repo.listBodyweight()).toEqual([]);
  });

  it('keeps custom exercises, goals and bodyweight made before signing up', async () => {
    const server = new FakeServer();
    const a = await makePhone(server, { prefix: 'a' });
    const ex = await a.repo.saveCustomExercise({ name: 'Landmine Press', loggingType: 'weight_reps', primaryMuscles: ['shoulders'] });
    await a.repo.saveGoal({ exerciseId: ex.id, targetLoadTenths: 400, targetUnit: 'kg', minReps: 8, deadline: null });
    await a.repo.saveBodyweight({ date: '2026-11-20', loadTenths: 800, unit: 'kg' });
    await a.signUp('claim@example.test');
    expect((await a.repo.searchExercises({ text: 'landmine' })).map((e) => e.id)).toContain(ex.id);
    expect(await a.repo.listGoals()).toHaveLength(1);
    expect(await a.repo.listBodyweight()).toHaveLength(1);
  });
});
