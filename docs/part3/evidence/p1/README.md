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
| Native large title on tab screens | **Open.** The large title does not render on the near-empty placeholder screens; a standard title renders. Re-check in T041 when the Train screen has real content. |

Not verified at this checkpoint: anything on a physical iPhone; airplane mode (nothing in Phase 2
uses the network, and the catalog is bundled).
