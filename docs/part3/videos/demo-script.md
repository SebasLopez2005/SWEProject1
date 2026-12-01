# Demo video script (target 9:30, limit 10:00)

**Purpose (assignment):** show the final functionality, any gaps that came up, and how we
adjusted the spec artifacts to deal with them.
**Speakers:** Sebastian (S) and Diego (D).
**Screen:** the iPhone 17 Pro simulator on the left and GitHub or the editor on the right.

**Build.** Record on a development build, because the account demo uses the development test
server, which exists only in development builds by design (Constitution, security constraints).
Everything else behaves the same in Release.

```bash
cd apps/speckit
LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17 Pro"
```

**Before recording:**

- Erase the simulator so first launch shows the unit choice.
- Install the build.
- Profile → Developer → **Add 30 sample workouts** (after the first-launch segment).
- Keep `docs/part3/REPORT.md` §8 open in the browser.

---

## 0:00–0:30 · Intro (S)

> "This is the whole app, built slice by slice from SpecKit artifacts: P1 recording, P2 accounts
> and sync, P3 history and the exercise library, P4 progress, and P5 goals, export, bodyweight,
> reminders and warm-ups. Everything you see is saved on the phone first."

## 0:30–2:30 · P1: record a workout offline (D)

- First launch: choose **Kilograms** (FR-028).
- **Start empty workout** → add Bench.
- **+ Warm-up set**: 40 × 10, then check it.

  > "Warm-ups are labelled W and don't start rest. That's TR-04, added in P5."
- Record 75 × 6. The rest bar appears; show **+30 s**, then **Skip**.
- Force-quit and reopen: the workout is still there (FR-012, the non-negotiable principle).
- **Finish** → summary: "1 working set + 1 warm-up".
- Routines tab: start a routine with targets and show the pending rows (TR-01, TR-02).

## 2:30–3:30 · P2: account and sync (S)

- Profile → Back up and sync → create an account on the development test server.
- Show "Everything is uploaded".
- Developer → "Change on another phone" → the conflict card → **Keep this phone's**.

  > "The cloud SQL itself (RLS, a checked RPC, the change feed) is tested in real Postgres
  > (PGlite). The live Supabase project needs the owner's approval, and §8 says so."

## 3:30–5:00 · P3: history, corrections, library (D)

- History tab: rows with set counts; filter by exercise.
- Open a workout → **Edit workout** → move the date, delete a set.

  > "The prompt says 'This cannot be undone', because finished workouts have no undo. We caught
  > that on the simulator."
- Library → Bench → How to perform: photos at the pinned catalog revision, steps, and the
  male/female figure.
- **New exercise** "Ring Dips" is refused because the catalog has it, so use "Gymnastic Ring Dips".

## 5:00–6:30 · P4: progress (S)

- Profile → Progress: the bench line, then tap a point → **Open workout**.
- Weekly volume bars, with the comparison sentence.
- Muscle map, last 7 days → tap Chest.

  > "25 = 15 bench sets plus 10 pushup sets. Primary muscles count 1, secondary 0.5."
- Monthly report: December in progress, November complete, with new bests.

## 6:30–8:00 · P5: goals, bodyweight, export, reminders (D)

- Goals → New goal: Bench 80 kg × 5 → 93 %, with the best set and **Open workout**.
- Bodyweight: 80 kg and 177 lb → the trend shows 80.3 kg, and the reading stays in lb.
- Export my data → Create files → **Share** → the iOS share sheet → cancel → "not shared".
- Reminders: turn them on, the iOS prompt appears, pick Sun and Thu; then turn on **Alert when
  rest ends**.
- Record a set, go to the Home screen, and wait for the banner "Rest is over".

## 8:00–9:15 · Gaps and how we adjusted the artifacts (S)

Open REPORT §8:

- **P1 foreign keys.** P2's sync run showed that cascade deletes never ran in device
  transactions. Fixed in the driver; migration v3; research R23.
- **Stuck migration (P3).** A development database refused custom exercises. Migration v5 and a
  regression test fixed it, recorded in the P3 evidence.
- **Re-owning at sign-in (P5).** Custom exercises made before sign-in were not re-owned. Fixed
  with a test, and recorded as a P3 defect.
- **Scope decisions written into the spec.** TR-05 mobility and the TR-13 Live Activity are
  deferred, as Principle I requires.
- **Still open.** The live Supabase project, a VoiceOver pass, and T078 (a first-time tester).

## 9:15–9:30 · Close (D)

> "Five slices, 172 tasks, 206 tests, and every step is its own pull request, from #55 to #79."
