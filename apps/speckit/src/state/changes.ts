// T020 — scoped change events (research R9, FR-033, UI-05). The repository emits the scopes a
// mutation touched; screens listen only to the scopes they read.

export type ChangeScope = 'activeWorkout' | 'finishedWorkouts' | 'routines' | 'exercises' | 'settings' | 'rest' | 'sync' | 'goals' | 'bodyweight';

type Listener = (scopes: ReadonlySet<ChangeScope>) => void;

export function createChangeBus() {
  const listeners = new Set<{ scopes: ReadonlySet<ChangeScope>; fn: Listener }>();
  return {
    emit(scopes: readonly ChangeScope[]) {
      const touched = new Set(scopes);
      for (const l of listeners) {
        if ([...touched].some((s) => l.scopes.has(s))) l.fn(touched);
      }
    },
    subscribe(scopes: readonly ChangeScope[], fn: Listener): () => void {
      const entry = { scopes: new Set(scopes), fn };
      listeners.add(entry);
      return () => {
        listeners.delete(entry);
      };
    },
  };
}

export type ChangeBus = ReturnType<typeof createChangeBus>;
