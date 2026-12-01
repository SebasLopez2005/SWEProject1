# Quickstart: P5 verification

Rebuild the development client (new native modules), then use the sample data.

| # | Scenario | Expected | Spec |
| --- | --- | --- | --- |
| 1 | New goal: Bench 80 kg × 5 | Best qualifying set and % shown; Open workout opens it | FR-501, FR-502 |
| 2 | Delete the set that met a goal | The goal recalculates | FR-502 |
| 3 | Log bodyweight 80 kg and 177 lb; switch display to lb | Chart shows 176.4 and 177; readings keep their units | FR-503, SC-502 |
| 4 | Export last 30 days, sets and reports | Share sheet opens for sets.csv; cancelling sends nothing | FR-506–FR-508 |
| 5 | Reminders on, Mon and Thu 18:00, then change to Tue | Permission asked once; requests replaced | FR-509, SC-504 |
| 6 | Rest alert on; record a set; +30 s; skip | One request, replaced, then none | FR-510 |
| 7 | Add 2 warm-up sets and 3 working sets; finish | Summary counts 3 working and 2 warm-up; graph and map count 3 | FR-512, SC-505 |
| 8 | 200 % text on the new screens | Nothing cut off | FR-513 |
