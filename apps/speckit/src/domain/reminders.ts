// T416 — reminder content and scheduling arithmetic (TR-12, research R41). Original lines only;
// no medical or coaching claims.
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const MESSAGES = [
  'Your training log is ready when you are.',
  'A short session still counts. Log it when you start.',
  'Check your goals, then pick up where you left off.',
  'Planned to train today? Your routines are one tap away.',
  'Every logged set makes next time easier to plan.',
];

/** Expo weekday (1 = Sunday … 7 = Saturday) → a message, rotated so neighbouring days differ. */
export function reminderMessage(weekday: number): string {
  return MESSAGES[(weekday - 1) % MESSAGES.length];
}

/** Expo weekday of a YYYY-MM-DD calendar date. */
export function expoWeekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 1;
}

export function parseTime(t: string): { hour: number; minute: number } {
  const [hour, minute] = t.split(':').map(Number);
  return { hour, minute };
}
