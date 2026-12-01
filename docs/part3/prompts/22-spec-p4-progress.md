# Prompt 22 — spec, clarify, plan, tasks and analyze for P4

- **Commands:** `/speckit-specify`, `/speckit-clarify`, `/speckit-plan`, `/speckit-tasks` and
  `/speckit-analyze` on `specs/004-progress`. Each SpecKit template was committed first.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight. The owner asked
  for the recommended answer to every question.
- **Date:** 2026-12-01.

## Full prompt (feature description)

```text
P4 slice from the constitution: a lifter sees whether they are progressing. Cover and cite FW-20
to FW-24 (per-exercise graph with volume, reps-only and timed variants; period selector 4 weeks,
12 weeks, 1 year, all time; weekly volume with Monday weeks and zero-filled gaps; point
selection opens the workout), TR-07 (estimated training-volume muscle map, front and back,
legend, exact totals, accessible list, tap a region for contributions; scoring: primary 1.0,
secondary 0.5 per completed working set, bands 0, <3, <6, <10, 10+), TR-07A (male/female
figure from settings) and TR-08 (monthly report: sessions, working sets, volume, milestones,
comparison with the previous month on equal elapsed days). Keep CONTRACTS presentation rules:
every chart has a text summary and an accessible table; fewer than two points explains why.
Derive everything from the same local records as history so corrections and sync update it.
```

## Clarifications (recommended answers)

| Question | Answer | Why |
| --- | --- | --- |
| Where do the views live? | The Settings tab becomes Profile | TR-07 says "in Profile"; iOS shows at most five tabs |
| Chart library? | Own components on `react-native-svg` | Already installed; two simple charts don't justify Skia |
| Muscle-map periods | 7 days (default), 30 days, custom | The design's scoring proposal |
| Graph periods | 4 weeks, 12 weeks, 1 year, all time | A-GRA-3 |
| Milestones | A month's heaviest set per exercise that beats every earlier best | Explainable without 1RM formulas |

## Outputs

- `spec.md`: FR-401–FR-412, SC-401–SC-405, four user stories.
- `plan.md`: Constitution Check passes before and after design; no schema change.
- `research.md` R31–R36; `data-model.md` (one query); `contracts/screens-p4.md`;
  `quickstart.md` (9 scenarios).
- `tasks.md`: 16 tasks (T301–T316). Analyze found two issues, both resolved in the same PR.
