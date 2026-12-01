# Demo video script (target 9:00, limit 10:00)

**Purpose (assignment):** show the final functionality, any gaps that came up, and how we
adjusted the spec artifacts to deal with them.
**Speakers:** Sebastian (S) and Diego (D).
**Screen:** the iPhone 17 Pro simulator on the left and GitHub or the editor on the right. Record
on a **Release build** so the app runs without a development server:

```bash
cd apps/speckit
LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17 Pro" --configuration Release
```

**Before recording:**

- Erase the simulator (Device → Erase All Content and Settings) so first launch shows the unit
  choice.
- Install the Release build.
- Keep `docs/part3/REPORT.md` §8 open in the browser.

---

## 0:00–0:30 · Intro (S)

> "This is the app SpecKit's tasks produced for slice P1: recording workouts on the phone with no
> account and no connection. It's a Release build, so there's no development server behind it."

## 0:30–1:00 · First launch (D) · Story 5, scenario 1

- Show the unit choice and tap **Kilograms**.

> "The first thing it asks is kg or lb, before any workout. That's FR-028."

## 1:00–3:00 · Story 1: ad hoc logging (S) · scenarios 2–4

1. **Start empty workout** → **Add exercise** → search "bench" → Barbell Bench Press.
2. Type 60 and 12, then tap ✓. Point out "Saved on this device" and the rest countdown.
3. Tap ✓ on set 2. It is prefilled, so recording it is one tap.
4. Add **Pushups** (only a reps field) and **Plank** (only a seconds field). Record one set of
   each.
5. Open the menu on a set, choose **Delete**, then **Undo**. The set comes back in place.
6. Force-quit the app (swipe up in the app switcher) and reopen it. Train shows **Resume / Finish
   now / Discard**. Tap **Resume**: every set is there.

> "Each check-mark is one database transaction that also writes the pending change for later
> upload. That's why a force-quit loses nothing. Our durability test does this with twenty sets
> and three injected failures."

## 3:00–4:20 · Story 2: routines with targets (D) · scenario 5

1. Routines → **New routine** "Upper A" → Bench, 3 × 12 @ 60 kg → Save.
2. Train → **Start** Upper A. The rows show "Target 60 kg × 12".
3. Record 11 reps on set 1. Open the menu on set 3 and choose **Skip this set**.
4. Tap **Finish**. A confirmation says the pending sets will be saved as skipped.
5. The summary shows "1 of 3 planned" and the volume.

## 4:20–5:10 · Story 3: rest (S) · scenario 6

1. Start Upper A again and record a set. The rest bar counts down.
2. Tap **Pause**, then **+30 s**, then **Resume**.
3. Force-quit, wait about 10 s, and reopen. The remaining time is correct.

> "The rest timer stores a deadline, not a ticking counter, so closing the app doesn't break
> it. That's research decision R8."

## 5:10–6:10 · Story 4: reuse and catch-up (D) · scenario 7

1. On the summary, name the routine "Home Day", switch on **Use today's loads as targets**, look
   at the preview, then **Save routine**.
2. Train → **Log an earlier workout** → step back two days. The **›** button stops at today.
   Tap **Log**.
3. Finish it. The summary shows that date and "Duration: Not recorded".

## 6:10–7:20 · Story 5: units and text size (S) · scenarios 8–9

1. Record 60 kg. On the next row, tap **kg ⇅** → **Convert to 132.3 lb**.
2. Settings → **Pounds**. Back in the workout, the set shows "132.3 lb (60 kg)".

   > "Display only. The stored value is still 60 kg, and a test switches units five times to
   > prove it."

3. Settings → **A+** to 200 %. Show the workout: the set row wraps onto two lines and the rest
   controls move under the time. Set it back to 100 %.

## 7:20–8:40 · Gaps and how we adjusted the artifacts (D)

**Show:** `REPORT.md` §8.1, then one example diff each from PR #65, PR #67 and PR #69.

> "Building it exposed gaps the artifacts hadn't predicted. Our rule was to fix the artifact
> in the same PR. Three examples:"

- **PR #65.** Large titles were invisible inside the tab layout. We changed the plan's project
  structure to give each tab its own stack.
- **PR #67.** The spec said rest starts 'when another working set remains', which is undefined
  for ad hoc workouts. Research R8 now says rest starts after every ad hoc set.
- **PR #69.** At 200 % text, the text-size picker and several screens clipped. Task T071's
  checks found these problems. We fixed the layouts and recorded each one.

> "What's still open, and we say so in the report: only P1 is built. Accounts and sync,
> history, progress graphs, the muscle map and goals are slices P2 to P5, and they haven't
> been specified yet. Warm-up and mobility don't have a slice. The first-time-user timing,
> task T078, needs someone who has never seen the app. A real-phone airplane-mode run and a
> VoiceOver pass are listed as not verified."

## 8:40–9:00 · Close (S)

> "Seventy-seven of seventy-eight tasks are done, 104 tests pass, and every step is a pull
> request. Thanks for watching."

---

**Checklist:**

- [ ] Rehearse the taps once. Story 1 is the longest segment, so keep it under 2 minutes.
- [ ] If the video runs long, shorten Story 4 to the routine save only.
- [ ] Add both video links to `REPORT.md` §7 after uploading.
