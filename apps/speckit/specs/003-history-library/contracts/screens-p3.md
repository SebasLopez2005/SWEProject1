# Contract: screens (P3)

| Route | Purpose | Requirements |
| --- | --- | --- |
| `/(tabs)/history` | Paged list with date-range and exercise filters | FR-301, FR-303 |
| `/history/[id]` | Workout detail: sets in the preferred unit, duration, volume. Edit and delete actions | FR-302, FR-306 |
| `/history/edit/[id]` | Edit sets, entries and date, reusing EntryCard and SetRow | FR-304, FR-305 |
| `/(tabs)/library` | Search by name, muscle and equipment; recent and custom exercises; "New exercise" | FR-314 |
| `/exercise/[id]` | How to perform (photos, steps, muscle figure, male/female); History; rename and archive for custom | FR-308, FR-311, FR-315–FR-318 |
| `/exercise/edit` | Create or edit a custom exercise (name, type, muscles) | FR-309, FR-310, FR-312 |

"How to perform" is reachable from the library, from the exercise picker (an info button on
each row), and from the entry menu during a workout (FR-318). Every screen follows FR-319: 200 %
text, labels and 44 pt targets.
