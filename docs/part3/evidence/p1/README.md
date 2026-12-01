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
