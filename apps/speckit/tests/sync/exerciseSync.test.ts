// T204 — custom exercises sync before the workouts that use them (FR-313, CONTRACTS step 3).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { makePhone } from './phone';

describe('custom exercise sync', () => {
  it('reaches the second phone with the workout that uses it, and a rename follows', async () => {
    const server = new FakeServer();
    const a = await makePhone(server, { prefix: 'a' });
    const b = await makePhone(server, { prefix: 'b' });
    await a.signUp('ex@example.test');
    await b.signIn('ex@example.test');
    const ex = await a.repo.saveCustomExercise({ name: 'Ring Dips', loggingType: 'reps', primaryMuscles: ['chest'] });
    const w = await a.repo.startWorkout();
    const e = (await a.repo.addEntry(w.id, ex.id)).entries[0].id;
    await a.repo.recordSet(e, null, { reps: 12 });
    await a.repo.finishWorkout(w.id);
    const s = await a.sync();
    expect(s.uploaded).toBeGreaterThanOrEqual(2);
    const order = server.changes.map((c) => c.aggregateType).filter((t) => t === 'exercise' || t === 'workout');
    expect(order.indexOf('exercise')).toBeLessThan(order.indexOf('workout'));
    await b.sync();
    expect((await b.repo.getWorkout(w.id)).entries[0].exercise.name).toBe('Ring Dips');
    await a.repo.saveCustomExercise({ id: ex.id, name: 'Ring Dip', loggingType: 'reps', primaryMuscles: ['chest'] });
    await a.sync();
    await b.sync();
    expect((await b.repo.getExercise(ex.id)).name).toBe('Ring Dip');
  });
});
