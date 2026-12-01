// Hands an exercise chosen in the picker back to the screen that opened it (the routine editor).
// The workout uses the picker directly with a workoutId instead.
import type { Exercise } from '../domain/types';

let pending: ((e: Exercise) => void) | null = null;

export function onNextPick(handler: (e: Exercise) => void) {
  pending = handler;
}

export function deliverPick(e: Exercise): boolean {
  const h = pending;
  pending = null;
  if (!h) return false;
  h(e);
  return true;
}
