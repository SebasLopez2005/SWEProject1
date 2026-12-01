# P1 evidence

Simulator: iPhone 17 Pro, iOS 26.5, native development build of `apps/speckit`.

## Phase 1–2 checkpoint (2026-12-01)

Checkpoint from tasks.md: "`npm test` passes T007–T010; the app launches offline to the unit
choice, then to empty tabs."

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | 29/29 pass (dates 5, units 8, validation 9, repository foundation 7) |
| First launch shows the unit choice | Pass — [phase2-01-unit-onboarding.png](phase2-01-unit-onboarding.png) |
| Choosing kg saves the setting and opens the tabs | Pass — [phase2-02-tabs-after-unit.png](phase2-02-tabs-after-unit.png) |
| Native tab bar (Train, Routines, Settings) | Pass |
| Native large title on tab screens | Open at Phase 2; **resolved in T041**: the cause was an opaque `headerLargeStyle` background, which on iOS 26 draws over the large title. It is now transparent. |

Not verified at this checkpoint: anything on a physical iPhone; airplane mode (nothing in Phase 2
uses the network, and the catalog is bundled).

## User Story 1 checkpoint (2026-12-01)

Quickstart scenarios 2–4 on the simulator, plus the automated suite.

| Check | Result | Evidence |
| --- | --- | --- |
| `npm test` | 58/58 pass (9 files), including durability: 20/20 sets after 20 reopen cycles, 3 injected storage failures never recorded (SC-002) | — |
| Start an empty workout; large title on Train | Pass | [us1-01-train.png](us1-01-train.png) |
| Search by part of the name, any case (FR-018) | Pass ("bench press - medium") | [us1-02-search.png](us1-02-search.png) |
| Inline row: type 60 kg × 8, one check-mark; recorded row shows "(132.3 lb)" | Pass | [us1-03-set-recorded.png](us1-03-set-recorded.png) |
| Next row prefilled; recorded with one tap (SC-003 "one tap") | Pass | [us1-04-one-tap-prefilled.png](us1-04-one-tap-prefilled.png) |
| Reps-only exercise asks only for reps (FW-03) | Pass (Pushups) | [us1-05-reps-only.png](us1-05-reps-only.png) |
| Force-quit and reopen: Resume / Finish now / Discard with all 3 sets (FR-014) | Pass | [us1-06-resume-after-force-quit.png](us1-06-resume-after-force-quit.png) |
| Delete a set with confirmation, renumber, Undo restores it (FR-008) | Pass | [us1-07-delete-undo.png](us1-07-delete-undo.png) |
| Finish summary: 3 sets, 960 kg volume, 15 bodyweight reps separate (FR-010) | Pass | [us1-08-summary.png](us1-08-summary.png) |
| Empty search shows recently used first (FR-018) | Pass | [us1-09-recent-first.png](us1-09-recent-first.png) |
| Next workout shows "Last time" and prefills from it (FR-006, FR-007) | Pass | [us1-10-last-time-prefill.png](us1-10-last-time-prefill.png) |

Not verified in the simulator: a timed exercise (Plank) end to end (covered by repository tests);
the "under 0.5 s with 30 workouts" timing (T074); airplane mode. The development build loads
JavaScript from Metro, so turning the network off would also cut the dev server; the app itself
makes no network requests (no networking code exists in P1). A release build test is listed for
the Polish phase.

Found and fixed during the check: the large title (above); dark status-bar text on pushed
screens (now forced light); the second row of a grouped list was indented because the separator
inset shifted the row (separator drawn as its own line); search auto-capitalized the first letter
(off).

## User Story 2 checkpoint (2026-12-01)

Quickstart scenario 5 on the simulator, plus the automated suite.

| Check | Result | Evidence |
| --- | --- | --- |
| `npm test` | 71/71 pass (10 files): routine validation, duplicate names ignoring case and spaces, edit/reorder, delete with tombstone, snapshot unaffected by later edit or delete, skip/unskip/undo, extra sets, planned finish confirmation | — |
| Create "Upper A": Bench 4 × 12 @ 60 kg, RIR 1–3, default rest (FR-019, FR-020) | Pass | [us2-01-routine-editor.png](us2-01-routine-editor.png), [us2-02-routines-list.png](us2-02-routines-list.png) |
| Start it from Train (FR-026) | Pass | [us2-03-train-start-routine.png](us2-03-train-start-routine.png) |
| Four pending rows with "Target 60 kg × 12 · RIR 1–3", prefilled from the target; all four visible (UI-04) | Pass | [us2-04-planned-rows-targets.png](us2-04-planned-rows-targets.png) |
| Record 11 reps, RIR 2: done row keeps "Target … × 12"; skip row 4 shows Skipped + Restore (TR-02, FR-022) | Pass | [us2-05-done-vs-target-and-skipped.png](us2-05-done-vs-target-and-skipped.png) |
| Finish: "2 planned sets will be saved as skipped" (FR-024) | Pass | [us2-06-finish-confirmation.png](us2-06-finish-confirmation.png) |
| Summary "1 of 4 planned", 660 kg | Pass | [us2-07-summary-planned.png](us2-07-summary-planned.png) |
| Discard confirmation names the set count and says it cannot be undone (FR-015) | Pass | — |

Not exercised in the simulator (covered by repository tests): undo of a done row, deleting a
routine, extra sets on a planned entry, time targets.

Found and fixed during the check: a recorded planned row no longer showed its target, so the
spec's "the target still reads 12" was not visible. The target now stays under the recorded
values.

## User Story 3 checkpoint (2026-12-01)

Quickstart scenario 6 on the simulator, plus the automated suite.

| Check | Result | Evidence |
| --- | --- | --- |
| `npm test` | 85/85 pass (12 files): deadline math, pause/resume/+30 s, never negative, entry vs default rest, "no rest", one countdown, cleared on undo/finish/discard, rest controls write no pending change | — |
| Routine edited to custom rest 90 s | Pass | [us3-01-custom-rest-90.png](us3-01-custom-rest-90.png) |
| Recording set 1 starts a 1:30 countdown (FR-026) | Pass | [us3-02-rest-started.png](us3-02-rest-started.png) |
| Force-quit for 10 s and reopen: countdown shows the right remaining time (1:29 → 1:05 after 24 s wall time including relaunch) | Pass | [us3-03-after-reopen.png](us3-03-after-reopen.png) |
| Pause, +30 s: frozen at 1:30 while paused | Pass | [us3-04-paused-plus-30.png](us3-04-paused-plus-30.png) |
| Resume runs again | Pass | [us3-05-resumed.png](us3-05-resumed.png) |
| Recording set 2 replaces the countdown with a new 1:30 (one countdown) | Pass | [us3-06-next-set-replaces.png](us3-06-next-set-replaces.png) |
| Skip removes it | Pass | [us3-07-skipped.png](us3-07-skipped.png) |

Not exercised in the simulator (covered by tests): no countdown after the last planned set, "no
rest" entries, clearing on undo, finish or discard. The Lock Screen countdown and rest-end
alert are TR-13 (P5).

## User Story 4 checkpoint

Simulator: Finish now with skip confirmation, summary "2 of 4 planned", save workout as routine with results as targets, earlier-date stepper (Nov 28) and summary showing "Duration: Not recorded" (`us4-07-earlier-date-summary.png`). Earlier US4 screenshots were verified live but not saved.

## User Story 5 checkpoint (quickstart scenarios 8–9)

| Screenshot | Shows |
| --- | --- |
| `us5-01-kg-with-equivalent.png` | Set recorded as 60 kg shows "60 kg × 12 (132.3 lb)"; "Last time" also shows the equivalent. |
| `us5-02-convert-or-keep.png` | Tapping the row's unit asks "Convert to 132.3 lb" or "Keep 60 lb" (FR-031). |
| `us5-03-converted-row.png` | Convert chosen: the row reads 132.3 lb. |
| `us5-04-settings-lb.png` | Settings: preferred unit Pounds, equivalent on, default rest, text size. |
| `us5-05-settings-200.png`, `us5-06-text-size-stepper-200.png` | Settings at 200 % text, with the stepper that replaced the wrapping picker. |
| `us5-07-train-200.png` | Train at 200 %: Finish now and Discard stack instead of wrapping. |
| `us5-08-workout-lb-200.png` | Active workout at 200 % in lb: "132.3 lb × 12 (60 kg)", rest controls under the time, set row wraps to two lines. |
| `us5-09-recorded-in-lb-200.png` | Second set recorded in lb. |
| `us5-10-summary-lb-200.png` | Summary volume 3174.9 lb (60 kg × 12 converted plus 132.3 lb × 12, summed unrounded). |
| `us5-11-routine-editor-200.png`, `us5-12-routines-200.png` | Routine editor and list at 200 %: controls under the name, nothing truncated. |

Stored values read from the simulator database after switching kg → lb → kg: set 1 `600 | kg`,
set 2 `1323 | lb` (SC-007). The five-switch check is automated in `tests/repository/units.test.ts`.
Not verified: VoiceOver pass and Dynamic Type from iOS settings (the app uses its own text-size setting).

## Polish checkpoint (T073–T077)

| Check | Result | Evidence |
| --- | --- | --- |
| T073 dev seed | "Add 30 sample workouts" in a development build added 30 finished workouts (35 finished in total). The button is absent in the Release build. | `polish-04-release-no-developer.png`, `tests/repository/devSeed.test.ts` |
| SC-003 one tap, < 0.5 s with 30 workouts | Prefilled rows recorded with one tap each. Dev-build timings from tap to the re-rendered row: **41, 57, 58, 64 ms**. | Metro `[perf]` log (dev build). Release builds are faster but were not instrumented. |
| UI-04 Train | At 100 %: date, status, start actions and two routines visible without scrolling. | `polish-01-train-density.png` |
| SC-005 / scenario 10 | At 100 %: two exercises, Bench with 3 done rows plus the draft row and Squat with 1 done plus the draft, no scrolling inside a card. | `polish-02-workout-density.png` |
| T075 accessibility | Every `Pressable`, `Switch` and `TextInput` has an accessibility label, and every Pressable has a role (scripted audit). Number fields raised from 38 to 44 pt. Segmented options get 3 pt hit slop each side (44 pt). The pending-set number button's hit slop went from 8 to 11. | `src/ui/kit.tsx`, `src/ui/SetRow.tsx` |
| T077 checks | `npm run typecheck`, `npm run lint` and `npm test` (16 files, 104 tests) pass. | — |
| T077 release build without Metro | Release configuration installed. Nothing was listening on port 8081. The unfinished workout survived the reinstall and was finished with Finish now. Then Story 1 ran start to finish: Bench 2 × 60 kg × 12, Pushups 2 × 15, Plank 2 × 40 s. The summary showed 6 sets, 1440 kg, 30 bodyweight reps and 80 s timed. | `polish-03-release-resume.png`, `polish-05-release-story1.png`, `polish-06-release-summary.png` |

**Not verified (Constitution VI):**

- **True network-off run.** The Mac's network stayed on during the Release run; the simulator has no airplane-mode toggle. The JavaScript was bundled, Metro was off, and the app has no network code: a grep finds no `fetch`, `XMLHttpRequest` or `WebSocket` in `src/`. A physical-device airplane-mode run is still owed.
- **VoiceOver.** Reading order and spoken labels were not checked with VoiceOver; only the labels and roles in code were audited.
- **Release timing.** SC-003 was measured in a development build only.
- **T078 / SC-004.** Timing a first-time user needs a person new to the app. This is open; Diego can recruit a tester.
