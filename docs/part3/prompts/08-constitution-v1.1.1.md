# Prompt 08 — constitution amendment v1.1.0 → v1.1.1

- **Command:** `/speckit-constitution` (SpecKit 1.4.5).
- **Agent:** Claude Code, Claude Opus 5.5. Approved by Sebastian Lopez as part of the analyze
  remediation (finding C1).
- **Date:** 2026-11-30.

## Full prompt

```text
/speckit-constitution
Analyze finding C1 showed that Principle I's rule "every spec requirement, plan decision and task
MUST cite the requirement IDs it serves" cannot be met by setup and tooling tasks (create the
project, configure lint, build the catalog), which serve no single requirement. Keep the rule
strict for requirements, plan decisions and story tasks, and let setup and tooling tasks cite
the plan or research decision that requires them. Change nothing else.
```

## Change

| Before (v1.1.0) | After (v1.1.1) |
| --- | --- |
| Every spec requirement, plan decision and task MUST cite the requirement IDs it serves. | Every spec requirement and plan decision MUST cite the requirement IDs it serves. Every task MUST cite the requirement or success criterion it implements; setup and tooling tasks that serve no single requirement cite the plan or research decision that requires them instead. |

## Version decision

PATCH (1.1.0 → 1.1.1). The principle and its intent (full traceability) are unchanged; the
amendment states how setup and tooling tasks satisfy it. No principle was added, removed or
redefined. The P1 tasks already follow the new wording after the analyze remediation (78/78
tasks cite a requirement, success criterion or research decision).

## Why this is where we stopped improving the constitution (for now)

The constitution has now been tested by every SpecKit step on P1: specify and clarify (found the
TR-04/TR-05 gap), plan (Constitution Check passed 7/7 before and after design), tasks (the
"tests requested" rule worked as intended) and analyze (this wording fix). The remaining open
item, placing TR-04 and TR-05 in a slice, is a scope decision for the team, not a rule defect.
