// T074 — development-only timing for SC-003: from the check-mark tap until the workout screen has
// re-rendered with the recorded row. Logs to the Metro console; does nothing in release builds.
let tapAt: number | null = null;

export function markRecordTap(): void {
  if (__DEV__) tapAt = performance.now();
}

/** Call from the screen after a render that includes new data. */
export function reportRecordRendered(): void {
  if (!__DEV__ || tapAt == null) return;
  const ms = performance.now() - tapAt;
  tapAt = null;
  console.log(`[perf] set row shown as done ${ms.toFixed(0)} ms after the tap`);
}
