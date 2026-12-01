# Quickstart: validate P3

Run `npm run typecheck && npm run lint && npm test`. Then rebuild the dev client, because
`react-native-svg` and `expo-image` are native:

```bash
LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17 Pro"
```

| # | Scenario | Expected | Spec |
| --- | --- | --- | --- |
| 1 | Settings → Developer → Add 30 sample workouts; open History | 30 rows by date, then more on scroll | FR-301, SC-301 |
| 2 | Filter Bench in the last 2 weeks, then clear | Only matching workouts; clearing restores all | FR-303 |
| 3 | Open a workout, Edit, change a set from 8 to 10 reps | "Last time" shows 10 in a new workout | FR-304, SC-302 |
| 4 | Try to delete the only done set | Refused, with an offer to delete the workout | FR-305 |
| 5 | Delete a workout | Gone from History and from "Last time" | FR-306, SC-303 |
| 6 | Library → New exercise "Ring Dips" (reps only, chest and triceps); log a set; rename; archive | The new name shows in history; archived is hidden from search | FR-309–FR-312, SC-304 |
| 7 | Bench Press → How to perform; switch to female; airplane-mode copy | Photos alternate; steps and figure work offline | FR-315–FR-317, SC-305 |
| 8 | 200 % text on all new screens | Nothing cut off | SC-306 |
