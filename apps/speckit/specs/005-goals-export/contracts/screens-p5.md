# Screens: P5 (Profile tab)

| Route | Contents | Scopes |
| --- | --- | --- |
| `/settings` | Progress section gains Goals and Bodyweight. A "Your data" section has Export my data. A "Notifications" row leads to Reminders. | — |
| `/settings/goals` | Goal cards: exercise, target, best qualifying set, % bar, met / not met, deadline note, "Open workout"; "New goal" | `goals`, `finishedWorkouts`, `exercises` |
| `/settings/goal-edit` | Exercise (picker), target load and unit, minimum reps, optional deadline stepper, Save and Delete | — |
| `/settings/bodyweight` | Add reading (date stepper, weight, unit), trend chart and table in the display unit, list with edit and delete, target weight and date | `bodyweight`, `settings` |
| `/settings/export` | Period (30 days, custom, all time), file toggles (sets on, reports on, bodyweight off), Export, then a Share button per file | — |
| `/settings/reminders` | Permission status, master switch, weekday chips, time stepper (15 min steps), rest-end alert switch | `settings` |
| Workout entry | "Add warm-up set" in the entry menu; warm-up rows labelled W | `activeWorkout` |
