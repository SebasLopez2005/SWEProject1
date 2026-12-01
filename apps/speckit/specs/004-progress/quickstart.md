# Quickstart: P4 verification

Use a development build with the 30 sample workouts (Settings → Developer). Paths are relative
to `apps/speckit`.

```bash
npm run typecheck && npm run lint && npm test
```

| # | Scenario | Expected | Spec |
| --- | --- | --- | --- |
| 1 | Profile → Progress → Bench; 4 weeks, then All time | One point per workout, oldest first; the summary changes with the period | FR-401, FR-402 |
| 2 | Tap a point, then Open workout | Date and value shown; the workout opens | FR-404 |
| 3 | Weekly volume | Monday weeks, zero-filled; "This week so far"; comparison sentence | FR-403 |
| 4 | Show numbers | Table matches the chart | FR-405 |
| 5 | Muscle map, last 7 days; tap Chest | Chest shaded by band; contributions listed with sets and credit | FR-406, FR-407 |
| 6 | Switch the figure to female in Settings | The map uses the female figure | FR-408 |
| 7 | Monthly report for this month and the previous one | "In progress" with equal-day comparison; previous month complete; milestones | FR-409 |
| 8 | Delete a set in History, return to Progress and the map | Values drop without a restart | FR-411, SC-404 |
| 9 | 200 % text on all three screens | Nothing cut off | FR-412 |
