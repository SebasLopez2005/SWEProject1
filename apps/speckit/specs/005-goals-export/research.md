# Research: Goals, Export, Bodyweight, Reminders and Warm-ups

Numbering continues from P4 (R36).

## R37. Goal evaluation

- **Decision:** a set qualifies when it is a done **working** set of the goal's exercise in a
  finished or active workout, with `reps ≥ minReps`. Its load and the target are both converted
  to kg without rounding and compared with a 1e-9 tolerance. "Best" is the qualifying set with
  the highest kg (earliest date on ties). Progress = best / target, capped at 100 %.
  TR-09's example: 225 lb = 102.0582 kg, so 102.1 kg × 5 meets it and 230 lb × 3 does not
  qualify (too few reps).
- **Alternative rejected:** estimated 1RM against the target (not what TR-09 asks for).

## R38. Sync for new records

- **Decision:** `goal` and `bodyweight` are new aggregate types. The P3 `sync_aggregate_type`
  table makes the cloud side a two-row insert. On the phone, `SYNC_TYPES`, `apply.ts` and
  `SCOPES_FOR` gain the types, and the push order puts `exercise` first (CONTRACTS: custom
  exercises before goals). The bodyweight target and reminder preferences are settings fields,
  so they reuse the settings record. OS request ids live in `device_state` and are never
  uploaded.

## R39. Bodyweight

- **Decision:** readings keep `load_tenths` and `unit` as entered, like sets. The chart converts
  to the display unit without rounding (Constitution IV) and reuses P4's `LineChart` and
  `DataTable`. The target is drawn as a text line under the chart.

## R40. Export

- **Decision:**
  - `src/domain/csv.ts` builds RFC 4180 rows (quote fields containing `"`, `,`, CR or LF; double
    inner quotes; CRLF line ends) with a UTF-8 BOM so spreadsheet apps detect UTF-8.
  - `expo-file-system` writes the files to the cache directory under `export-<date>/`.
  - React Native `Share.share({ url })` opens the iOS share sheet. It takes one URL, so the
    export writes one file per choice, and the screen has a "Share" button for each file.
  - Files: `sets.csv`, `monthly.csv`, `bodyweight.csv`.
- **Alternatives rejected:** `expo-sharing` (another native module for the same sheet); a ZIP
  (spreadsheets cannot open it directly).

## R41. Reminder scheduling

- **Decision:**
  - `expo-notifications` weekly triggers (`weekday`, `hour`, `minute`), one per chosen day.
  - The scheduler cancels every id it stored before scheduling new ones, so changes replace and
    never duplicate (SC-504).
  - Finishing a workout on a reminder day cancels that day's request and schedules it again
    from next week: a `date` trigger for the next occurrence, then the weekly one.
  - Messages rotate by weekday from five original lines.
  - A tap opens `/train`, handled by a response listener in the root layout.
- **Simplification:** after cancelling today's reminder, the weekly trigger for that weekday is
  re-added. iOS only fires future occurrences, so the next one is next week.

## R42. Rest-end alert

- **Decision:** whenever the repository changes the rest state (start, pause, resume, +30 s,
  skip, undo source, finish, discard), the scheduler cancels the stored rest request. When rest
  is running and the alert is on, it schedules a `timeInterval` trigger for the remaining time.
  It is driven from the existing `rest` change scope, so no repository code changes.

## R43. Warm-up sets

- **Decision:** migration v6 rebuilds `set_row` with `phase IN ('warmup', 'working')`. No table
  references `set_row`, so the rebuild is safe with foreign keys on.
  - `addWarmupSet(entryId)` inserts a pending warm-up row before the first working row.
  - Recording a warm-up never starts rest.
  - Every working-set read filters `phase = 'working'`: the summary, history counts, "Last time",
    prefill, exercise history, P4, goals, and the `LAST_SET` rule (a finished workout keeps at
    least one working set).
  - The UI labels warm-up rows "W".
- **Alternative rejected:** a separate warm-up table (every set query would need a union).

## R44. Deferred items

- The TR-05 mobility block and the TR-13 Live Activity are reported as gaps (spec
  clarifications). The rest countdown already survives locking (P1). The rest-end alert covers
  the "alert when rest ends" need without a widget extension.
