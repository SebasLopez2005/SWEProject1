# Demo video script, word for word (limit 10:00)

**Purpose (assignment):** show the final functionality, the gaps that came up, and how we adjusted
the spec artifacts to deal with them.

**How to read this:** each segment has **Do** (what to tap, shown on the mirrored phone) and
**Say** (read exactly as written while doing it). Do the steps in order; say the text while the
steps happen. Sebastian (S) and Diego (D) swap by segment, as marked: one person taps while the
other talks, or the same person does both.

**Length:** about 1,050 spoken words plus the taps and a 30-second wait, roughly 9 to 9½ minutes. Practice once.
If it runs long, skip the lines marked *(optional)*.

---

## Setup before recording (not on video)

1. Install the TestFlight build on the iPhone and open it once.
2. First launch: choose **Kilograms (kg)**. Stop there; don't record anything yet.
3. **Profile → Back up and sync → Sign in** with `sim-demo@example.test` and its password. Wait
   for "Everything is uploaded". The phone now has the 30 sample workouts, a goal and two
   bodyweight readings from the cloud.
4. **Profile → Rest timer → Default rest:** set it to **30 s** with **−15 s** (so the rest-end alert arrives
   quickly in segment 6).
5. On the Mac: open **iPhone Mirroring**, and a browser tab with the walkthrough deck at
   slide 26 ("When building proved an artifact wrong…") or `docs/part3/REPORT.md` §8.
6. Start screen recording (QuickTime: File → New Screen Recording, with the mic on). Put the
   phone window large on the left and the browser on the right.
7. Phone: Do Not Disturb off, so the rest notification shows.

---

## 1 · Intro (S, 0:00–0:30)

**Do:** show the phone on the Train tab.

**Say:**
This is the final Fitness and Workout Log app, running on a real iPhone from TestFlight and
mirrored to the Mac. Everything we show was built from our SpecKit artifacts in five slices:
P1 is offline recording, P2 is accounts and sync, P3 is history and the exercise library, P4 is
progress, and P5 is goals, export, bodyweight, reminders and warm-ups. At the end we'll show the
gaps we found and how we fixed the artifacts.

## 2 · P1: record a workout with no connection (D, 0:30–2:40)

**Do:**
1. Open Control Center and turn on **Airplane Mode**. Close Control Center.
2. Train → **Start empty workout** → **Add exercise** → search "bench" → pick **Barbell Bench
   Press - Medium Grip**.
3. Tap **+ Warm-up set**, enter 40 kg × 10, and record it.
4. Record a working set: 70 kg × 8. The rest countdown appears.
5. Tap **+30 s** on the rest bar, then **Skip rest**.
6. Record a second working set, 70 kg × 8 (the row is already prefilled).
7. Swipe up to the app switcher and swipe the app away. Reopen it.
8. The workout is still there. Tap **Finish** → confirm → the summary appears.
9. On the summary, under **Save as routine**, save it as "Push day".

**Say:**
First, P1. I'm turning on airplane mode, so there's no connection at all. I start an empty
workout and add bench press from the bundled exercise catalog, which works offline.

This is a warm-up set. It's labelled W, and it doesn't start the rest timer, because warm-ups
don't count as working sets. That was a requirement no slice owned at first; we settled it in
the P5 spec.

Now a working set. As soon as I record it, it's saved on the phone in a single transaction, and
the rest countdown starts. I can add thirty seconds or skip it. The next set is already
prefilled with what I just did, so it's one tap.

Now the most important test: I force-quit the app in the middle of the workout and open it
again. The workout and every set are still there. That's our only non-negotiable principle,
offline durability: a confirmed set is never lost.

I finish the workout and get a plain summary: one warm-up and two working sets. From here I can
save it as a routine, so next time I can start from it with the targets filled in.

## 3 · P2: sync when the connection comes back (S, 2:40–3:40)

**Do:**
1. Profile → **Back up and sync**. The status shows **Waiting to upload**.
2. Open Control Center and turn **Airplane Mode** off.
3. Watch the status change to **Uploading…** and then **Everything is uploaded**.

**Say:**
That's P2. This phone is signed in, but since we were offline, the account screen says the
workout is waiting to upload. Nothing was lost; it's queued in the outbox that P1 already wrote.

I turn airplane mode off, and it uploads on its own. Now everything is uploaded to our Supabase
project. In the cloud, each user can only read their own data, and every write goes through one
function that checks it. If two phones change the same record, the app keeps both versions until
the user chooses, instead of silently overwriting one. *(optional)* The earlier workouts you'll
see next were recorded on the simulator and synced down to this phone from the same account.

## 4 · P3: history, corrections and the library (D, 3:40–5:10)

**Do:**
1. **History** tab: scroll the list.
2. Tap the filter and choose **Barbell Bench Press - Medium Grip**; then **Clear filters**.
3. Open the workout you just recorded → **Edit workout** → change one set to 72.5 kg → save.
4. Go to the **Library** tab → search "bench" → open **Barbell Bench Press - Medium Grip** → **How to perform**.
   Scroll to the photos, steps and the body figure.
5. Back in Library → **New exercise** → type "Ring Dips" → the duplicate warning shows → change it
   to "Gymnastic Ring Dips" → **Save exercise**.

**Say:**
P3 adds history. Here are all the finished workouts, newest first, with their exercises and set
counts. I can filter by an exercise and clear the filter again.

I can also correct a finished workout. I'll open the one I just recorded and change a set from
70 to 72.5 kilos. Every screen that uses this data updates, including the progress graphs we'll
see next. Deleting a set in a finished workout asks for confirmation and says it can't be undone.
That wording was a gap we caught on the simulator, because finished workouts have no undo.

The Library tab has the whole exercise catalog. Each exercise has a "How to perform" page with
photos, numbered steps and a body figure showing the primary and secondary muscles.

I can also create my own exercise. "Ring Dips" is refused because the catalog already has it,
so I'll call it "Gymnastic Ring Dips". Custom exercises sync to the account like everything
else.

## 5 · P4: progress (S, 5:10–6:40)

**Do:**
1. **Profile → Progress**. Choose **Barbell Bench Press - Medium Grip**. Tap a point on the line → **Open
   workout** → go back.
2. Scroll to **Weekly volume**; tap a bar.
3. Profile → **Muscle map** → period **30 days** → tap **Chest**.
4. Profile → **Monthly report** → step back to the previous month with **Previous month**.

**Say:**
P4 answers the question "am I progressing?". This is the bench press over time: one point per
workout, showing total volume. Tapping a point shows its numbers and opens that workout.

Below is weekly volume, in Monday-to-Sunday weeks, with empty weeks shown as zero and a sentence
comparing the last two weeks. Every chart has a text summary and a table of its numbers, for
accessibility.

This is the muscle map for the last thirty days. Each completed working set counts one for its
primary muscles and a half for secondary muscles. Tapping chest shows exactly which exercises
contributed. Warm-ups don't count here: analyze found that the first P4 plan had no way to
exclude them, so the query now only counts working sets.

And the monthly report compares sessions, sets and volume with the previous month, on the same
number of days, and lists new personal bests.

## 6 · P5: goals, bodyweight, export, reminders (D, 6:40–8:30)

**Do:**
1. Profile → **Goals** → **New goal**: Barbell Bench Press - Medium Grip, target 80 kg, minimum reps 5 →
   **Save goal**. Show the progress percentage and the best set.
2. Profile → **Bodyweight**: add a reading of 176 lb (switch the unit for this reading). Show
   the trend.
3. Profile → **Export my data** → **Create files** → **Share** → the iOS share sheet appears →
   close it.
4. Profile → **Reminders**: turn on **Remind me to train** → allow the iOS prompt → pick two days.
   Make sure **Alert when rest ends** is on.
5. Train → start an empty workout, add bench, record one set → swipe home → wait for the
   **Rest is over** banner (about 30 s) → tap it to return to the workout. Then discard the
   workout.

**Say:**
P5 adds goals. I'll set a bench press goal of 80 kilos for at least five reps. The app finds my
best qualifying set and shows how close I am, with a link to that workout. Warm-up sets never
count toward a goal.

Bodyweight is optional. I can log a reading in pounds even though my default is kilos; it's
stored exactly as I typed it and converted only for display, so the trend never drifts.

Export my data creates CSV files of my sets and monthly reports, and hands them to the iOS share
sheet. Nothing leaves the phone unless I pick a destination.

Reminders are opt-in. When I turn them on, iOS asks for permission, and I choose the days.
There's also an alert when rest ends. I'll record a set and leave the app. While we wait: the
Lock Screen Live Activity from our requirements was deferred, and we wrote that down in the P5
spec as a deviation, because the constitution doesn't allow silent scope changes. And here's the
notification, "Rest is over". Tapping it brings me straight back to the workout.

## 7 · Gaps and how we adjusted the artifacts (S, 8:30–9:30)

**Do:** switch to the browser: deck slide 26, or REPORT.md §8. Point at each row as you mention
it.

**Say:**
Building the app exposed gaps, and every time we fixed the artifact as well as the code, in the
same pull request. Analyze on P1 found that setup tasks couldn't follow principle one, so we
patched the constitution to version 1.1.1. The catalog rule sent Hang Clean to timed sets, so
research R6 changed. Building sync in P2 showed that deletes never cascaded on the phone, a P1
bug, fixed with migration three and research R23. A development database stuck at version four
in P3 led to migration five and a regression test. Analyze on P4 found the warm-up gap and
changed the data model's query. And in our final review we found the P4 spec had been committed
as a blank template, so we restored it from the plan and tasks.

## 8 · Close (D, 9:30–9:45)

**Do:** back to the phone on the Train tab.

**Say:**
So that's the complete app: five slices, 171 of 172 tasks, 206 tests, and a real phone syncing
with the cloud. What's still open, like a first-time tester and a VoiceOver pass, is listed in
the report. Thanks for watching.
