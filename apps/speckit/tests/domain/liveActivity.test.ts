// Live Activity: workout + rest state → payload, and the start / update / end controller.
import { describe, expect, it } from 'vitest';
import type { EntryView, SetView, WorkoutView } from '../../src/data/workouts';
import { activityProps, currentEntry, sameProps, setLabel, targetLabel } from '../../src/domain/liveActivity';
import type { LoggingType } from '../../src/domain/types';
import { createActivitySync, WORKOUT_URL, type ActivityApi } from '../../src/liveActivity/sync';

const T0 = 1_700_000_000_000;

function set(position: number, over: Partial<SetView> = {}): SetView {
  return {
    id: `s${position}`,
    position,
    phase: 'working',
    state: 'pending',
    targetReps: 5,
    targetSeconds: null,
    targetLoadTenths: 1000,
    targetUnit: 'lb',
    targetRirMin: null,
    targetRirMax: null,
    actualLoadTenths: null,
    actualUnit: null,
    actualReps: null,
    actualSeconds: null,
    actualRir: null,
    completedAt: null,
    ...over,
  };
}

const done = (position: number, at: number, over: Partial<SetView> = {}) => set(position, { state: 'done', completedAt: at, ...over });

function entry(name: string, sets: SetView[], loggingType: LoggingType = 'weight_reps'): EntryView {
  return {
    id: `e-${name}`,
    position: 0,
    unit: 'lb',
    restMode: 'default',
    restSeconds: null,
    planned: true,
    exercise: { id: name, sourceId: name, name, loggingType, category: '', equipment: '', primaryMuscles: [], secondaryMuscles: [], instructions: '', custom: false, archived: false, everUsed: true },
    sets,
  } as EntryView;
}

function workout(entries: EntryView[], over: Partial<WorkoutView> = {}): WorkoutView {
  return { id: 'w1', workoutDate: '2026-12-17', state: 'active', startedAt: T0, finishedAt: null, lastSetAt: null, routineId: 'r1', routineName: 'Push A', revision: 0, entries, ...over };
}

describe('live activity content', () => {
  it('shows the first exercise, set 1 of N and the planned target at the start', () => {
    const w = workout([entry('Bench Press', [set(1), set(2), set(3), set(4)]), entry('Dips', [set(1)])]);
    expect(activityProps(w, null)).toEqual({
      title: 'Push A',
      startedAt: T0,
      exercise: 'Bench Press',
      setLabel: 'Set 1 of 4',
      target: '4×5 @ 100 lb',
      restEndsAt: null,
      restPausedMs: null,
      setsDone: 0,
    });
  });

  it('advances the set and carries a running rest deadline', () => {
    const w = workout([entry('Bench Press', [done(1, T0 + 60_000), set(2), set(3)])]);
    const p = activityProps(w, { setId: 's1', deadlineAt: T0 + 150_000, remainingMs: null });
    expect(p).toMatchObject({ setLabel: 'Set 2 of 3', restEndsAt: T0 + 150_000, restPausedMs: null, setsDone: 1 });
  });

  it('reports a paused rest by its remaining time', () => {
    const p = activityProps(workout([entry('Row', [set(1)])]), { setId: 's1', deadlineAt: null, remainingMs: 42_000 });
    expect(p).toMatchObject({ restEndsAt: null, restPausedMs: 42_000 });
  });

  it('follows the exercise the lifter just logged, even out of order', () => {
    const bench = entry('Bench Press', [set(1), set(2)]);
    const dips = entry('Dips', [done(1, T0 + 5_000), set(2)]);
    expect(currentEntry([bench, dips])?.exercise.name).toBe('Dips');
  });

  it('moves on to the next exercise with open sets once one is complete', () => {
    const bench = entry('Bench Press', [done(1, T0 + 1_000), done(2, T0 + 2_000)]);
    const dips = entry('Dips', [set(1)]);
    expect(currentEntry([bench, dips])?.exercise.name).toBe('Dips');
  });

  it('stays on the last logged exercise when everything is done', () => {
    const bench = entry('Bench Press', [done(1, T0 + 1_000), done(2, T0 + 2_000)]);
    const dips = entry('Dips', [done(1, T0 + 9_000)]);
    expect(currentEntry([bench, dips])?.exercise.name).toBe('Dips');
    expect(setLabel(bench)).toBe('All 2 sets done');
  });

  it('labels warm-ups and does not count them as working sets', () => {
    const e = entry('Squat', [set(1, { phase: 'warmup' }), set(2), set(3)]);
    expect(setLabel(e)).toBe('Warm-up');
    expect(targetLabel(e)).toBe('2×5 @ 100 lb');
    const w = workout([entry('Squat', [done(1, T0, { phase: 'warmup' }), set(2), set(3)])]);
    expect(activityProps(w, null)).toMatchObject({ setLabel: 'Set 1 of 2', setsDone: 0 });
  });

  it('formats timed, bodyweight and ad hoc targets', () => {
    expect(targetLabel(entry('Plank', [set(1, { targetReps: null, targetSeconds: 30, targetLoadTenths: null })], 'seconds'))).toBe('1×30 s');
    expect(targetLabel(entry('Pull-up', [set(1, { targetLoadTenths: null }), set(2, { targetLoadTenths: null })], 'reps'))).toBe('2×5');
    expect(targetLabel(entry('Curl', [set(1, { targetReps: null, targetLoadTenths: null })]))).toBeNull();
    expect(targetLabel(entry('Press', [set(1, { targetLoadTenths: 625, targetUnit: 'kg' })]))).toBe('1×5 @ 62.5 kg');
  });

  it('handles an empty or backdated workout', () => {
    const p = activityProps(workout([], { routineName: null, startedAt: null }), null);
    expect(p).toMatchObject({ title: 'Workout', startedAt: null, exercise: null, setLabel: null, target: null });
  });

  it('compares payloads by value', () => {
    const w = workout([entry('Bench Press', [set(1)])]);
    expect(sameProps(activityProps(w, null), activityProps(w, null))).toBe(true);
    expect(sameProps(activityProps(w, null), activityProps(w, { setId: 's1', deadlineAt: T0, remainingMs: null }))).toBe(false);
    expect(sameProps(null, null)).toBe(true);
  });
});

function fakeApi(existing = 0) {
  const log: string[] = [];
  let n = 0;
  const handle = (id: string) => ({
    update: async (p: { setLabel: string | null }, stale?: Date) => {
      log.push(`update ${id} ${p.setLabel}${stale ? ` stale@${stale.getTime()}` : ''}`);
    },
    end: async () => {
      log.push(`end ${id}`);
    },
  });
  const api: ActivityApi = {
    existing: () => Array.from({ length: existing }, (_, i) => handle(`old${i}`)),
    start: (p, url, stale) => {
      log.push(`start ${p.setLabel} ${url}${stale ? ` stale@${stale.getTime()}` : ''}`);
      return handle(`a${++n}`);
    },
  };
  return { api, log };
}

describe('live activity controller', () => {
  it('starts once, updates on change, skips identical states and ends with the workout', async () => {
    const { api, log } = fakeApi();
    const sync = createActivitySync(api);
    const w1 = workout([entry('Bench Press', [set(1), set(2)])]);
    const w2 = workout([entry('Bench Press', [done(1, T0 + 1), set(2)])]);
    await sync.sync(null, null);
    await sync.sync(w1, null);
    await sync.sync(w1, null);
    await sync.sync(w2, { setId: 's1', deadlineAt: T0 + 90_000, remainingMs: null });
    await sync.sync(null, null);
    await sync.sync(null, null);
    expect(log).toEqual([`start Set 1 of 2 ${WORKOUT_URL}`, `update a1 Set 2 of 2 stale@${T0 + 90_000}`, 'end a1']);
  });

  it('adopts an activity left from an earlier launch and ends duplicates', async () => {
    const { api, log } = fakeApi(2);
    const sync = createActivitySync(api);
    await sync.sync(workout([entry('Bench Press', [set(1)])]), null);
    expect(log).toEqual(['end old1', 'update old0 Set 1 of 1']);
  });

  it('ends a leftover activity when no workout is active', async () => {
    const { api, log } = fakeApi(1);
    await createActivitySync(api).sync(null, null);
    expect(log).toEqual(['end old0']);
  });

  it('never starts two activities for a burst of changes', async () => {
    const { api, log } = fakeApi();
    const sync = createActivitySync(api);
    const w = workout([entry('Bench Press', [set(1)])]);
    await Promise.all([sync.sync(w, null), sync.sync(w, null), sync.sync(w, null)]);
    expect(log.filter((l) => l.startsWith('start'))).toHaveLength(1);
  });

  it('starts a fresh activity after the system ended the old one', async () => {
    const log: string[] = [];
    let n = 0;
    const api: ActivityApi = {
      existing: () => [],
      start: () => {
        const id = ++n;
        log.push(`start ${id}`);
        return {
          update: async () => {
            if (id === 1) throw new Error('ended');
            log.push(`update ${id}`);
          },
          end: async () => undefined,
        };
      },
    };
    const sync = createActivitySync(api);
    await sync.sync(workout([entry('A', [set(1), set(2)])]), null);
    await sync.sync(workout([entry('A', [done(1, T0), set(2)])]), null);
    await sync.sync(workout([entry('A', [done(1, T0), set(2)])]), null);
    expect(log).toEqual(['start 1', 'start 2']);
  });
});
