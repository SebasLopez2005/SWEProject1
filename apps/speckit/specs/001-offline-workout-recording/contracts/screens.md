# Contract: Screens and navigation (P1)

UI contract for the routes in this slice, based on
`docs/part2/design/diagrams/03-navigation.mmd`, reduced to P1. Tabs use the native iOS tab bar;
stack screens use native large titles (UI-04).

| Route | Purpose | Key actions | Requirements |
| --- | --- | --- | --- |
| `/onboarding/unit` | First-launch kg or lb choice | Choose kg, Choose lb | FR-028 |
| `/(tabs)/train` | Start or resume | Resume, Finish now, Discard (if active); Start empty workout; Log an earlier workout; start a routine | FR-001, FR-002, FR-011, FR-014 |
| `/(tabs)/routines` | List routines | New routine, open, delete | FR-019 |
| `/routine/[id]` | Edit a routine | Name, add exercise, reorder, set count and targets, rest, save | FR-019, FR-020 |
| `/workout` | Active workout | Add exercise; per row: values, unit switch, check-mark, skip, edit, delete, undo; rest bar; Finish; Discard | FR-003–FR-008, FR-022–FR-024, FR-026, FR-027, FR-031 |
| `/exercise-picker` | Choose an exercise | Search text, muscle filter, recent list | FR-018 |
| `/workout/summary/[id]` | Finish summary | Save as routine, Done | FR-010, FR-024, FR-025 |
| `/(tabs)/settings` | Preferences | Unit, show equivalent, text size, default rest | FR-028, FR-030, FR-032, FR-026 |

## Set row layout

At 100 % text one row is: set number · previous value · weight field with unit · reps (or
seconds) field · RIR field (optional, collapsed when empty) · check-mark. Planned rows show the
target on a caption line. Above 150 % text the fields wrap onto a second line. Done rows are tinted
and show the equivalent unit when enabled.

## Save-state label

The active workout header shows "Saved on this device" after each commit, or "Not saved" with the
error when a write fails (FR-012, FR-016).
