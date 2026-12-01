// T406 — goal evaluation (SC-501, TR-09 example).
import { describe, expect, it } from 'vitest';
import { evaluateGoal, type GoalSet } from '../../src/domain/goals';

const goal = { targetLoadTenths: 2250, targetUnit: 'lb' as const, minReps: 5, deadline: null };
const set = (workoutId: string, date: string, loadTenths: number, unit: 'kg' | 'lb', reps: number): GoalSet => ({ workoutId, date, loadTenths, unit, reps });

describe('goal evaluation (TR-09)', () => {
  it('230 lb × 3 does not meet 225 lb × 5; 102.1 kg × 5 does', () => {
    const r1 = evaluateGoal(goal, [set('a', '2026-11-01', 2300, 'lb', 3)], '2026-12-01');
    expect(r1).toEqual({ best: null, met: false, percent: 0, deadlinePassed: false });
    const r2 = evaluateGoal(goal, [set('a', '2026-11-01', 2300, 'lb', 3), set('b', '2026-11-05', 1021, 'kg', 5)], '2026-12-01');
    expect(r2.met).toBe(true);
    expect(r2.best?.workoutId).toBe('b');
    expect(r2.percent).toBe(100);
  });

  it('102 kg × 5 is just short of 225 lb (102.06 kg) and reports 99 %', () => {
    const r = evaluateGoal(goal, [set('a', '2026-11-01', 1020, 'kg', 6)], '2026-12-01');
    expect(r.met).toBe(false);
    expect(r.percent).toBe(99);
  });

  it('picks the heaviest qualifying set, earliest on ties', () => {
    const r = evaluateGoal(goal, [set('a', '2026-11-03', 2000, 'lb', 5), set('b', '2026-11-01', 2000, 'lb', 8), set('c', '2026-11-02', 1800, 'lb', 10)], '2026-12-01');
    expect(r.best?.workoutId).toBe('b');
  });

  it('says the deadline passed only when the goal is not met', () => {
    expect(evaluateGoal({ ...goal, deadline: '2026-11-15' }, [], '2026-12-01').deadlinePassed).toBe(true);
    expect(evaluateGoal({ ...goal, deadline: '2026-11-15' }, [set('b', '2026-11-05', 1021, 'kg', 5)], '2026-12-01').deadlinePassed).toBe(false);
  });
});
