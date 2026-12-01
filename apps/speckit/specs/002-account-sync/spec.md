# Feature Specification: Accounts and Cloud Sync

**Feature Branch**: `speckit/18-spec-p2-sync`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "P2 slice from the constitution: a lifter signs in with email and
password, everything recorded on the phone (including what was recorded before signing in)
uploads automatically when there is a connection, and nothing is lost when uploads fail,
credentials expire or two phones disagree." Full prompt:
`docs/part3/prompts/16-spec-p2-account-sync.md`.

## Clarifications

### Session 2026-12-01

The team asked the agent to proceed with the recommended option for every question
(prompt 16).

- Q: When no cloud project is configured in a build, what does the account screen do? → A: It
  says cloud sync is not configured and the app keeps working on the device. A development-only
  in-memory test server can be switched on to demonstrate sync. It is gated so a release build
  cannot use it.
- Q: What happens to device data on sign-out? → A: Sign-out is allowed only when nothing is
  waiting or needs attention, unless the lifter explicitly chooses to discard it after a
  warning. The signed-out phone returns to an empty device profile. The account's records stay
  on the phone, invisible, and reappear when that account signs in again.
- Q: Which records sync in P2? → A: Workouts, routines and settings, the queue roots that exist
  so far. Later slices add their own roots (custom exercises, goals, bodyweight, reminders) to
  the same mechanism.
- Q: How are conflicts resolved for routines and settings? → A: The same way as workouts:
  keep this phone's version or keep the cloud version. Both stay visible until the lifter
  chooses. No automatic last-write-wins.
- Q: When does sync run? → A: When the app comes to the foreground, about 2 s after any
  local change, when the lifter taps "Sync now", and while active with bounded retries (5 s,
  15 s, 60 s, then each foreground). There is no background sync.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account and keep what I already logged (Priority: P1)

A lifter who has been logging on one phone without an account creates an account (or signs in)
with email and password. Everything already recorded on the phone becomes theirs and uploads.
(FW-09, SCOPE sign-in rule, P1 clarification 2)

**Why this priority**: without an owner there is nothing to upload. It is the gate for every
other cloud behavior.

**Independent Test**: log two workouts with no account, sign up, and see both marked
"Uploaded". The cloud then holds both, owned by the new account.

**Acceptance Scenarios**:

1. **Given** no account and two finished workouts on the phone, **When** the lifter signs up,
   **Then** both workouts, their routines and settings belong to the account and upload without
   another action.
2. **Given** the sign-up form, **When** the email is malformed or the password is shorter than 8
   characters, **Then** the form explains the problem inline and nothing is sent.
3. **Given** no connection, **When** the lifter tries to sign in for the first time, **Then**
   the app says a connection is needed for the first sign-in, and logging keeps working.
4. **Given** a previously signed-in account and no connection, **When** the app opens, **Then**
   that account's data opens and recording works.

---

### User Story 2 - See whether my work is uploaded (Priority: P2)

Every change shows one of six states: saved on this device, waiting to upload, uploaded, needs
sign-in, needs attention, or not saved. Upload happens automatically, and the lifter can force
it. (FW-09, Constitution II)

**Why this priority**: the constitution requires that connectivity alone never implies success.

**Independent Test**: with the server unreachable, record a set. The workout shows "Waiting to
upload". Restore the server: within one sync it shows "Uploaded" without any action.

**Acceptance Scenarios**:

1. **Given** a signed-in lifter and no connection, **When** a set is recorded, **Then** the
   workout says "Saved on this device · Waiting to upload".
2. **Given** pending changes, **When** the connection returns and the app is active, **Then**
   they upload in the order they were made, and the label becomes "Uploaded".
3. **Given** an upload whose reply was lost, **When** it is retried, **Then** the cloud does not
   create a second copy (same operation, same receipt).
4. **Given** the credentials have expired, **When** sync runs, **Then** uploads pause, the label
   says "Needs sign-in", and nothing local is deleted.
5. **Given** the server rejects an operation as invalid, **When** sync runs, **Then** that
   record says "Needs attention" with the reason. Other records keep uploading.

---

### User Story 3 - Use two phones without losing either version (Priority: P3)

Changes made on another phone arrive on this one. When both phones changed the same record,
the app keeps both and asks which to keep. (FW-09, CONTRACTS sync steps 6–7)

**Why this priority**: it needs Stories 1 and 2 first, and few lifters use two phones.

**Independent Test**: phone A and phone B start from the same routine. A renames it, and B
changes its sets while offline. When B reconnects it shows the routine as "Needs attention"
with both versions. Choosing either one leaves both phones identical after the next sync.

**Acceptance Scenarios**:

1. **Given** a workout finished on another phone, **When** this phone syncs, **Then** it
   appears in history and is used for "Last time".
2. **Given** a record deleted on another phone and unchanged here, **When** this phone syncs,
   **Then** it disappears here too.
3. **Given** the same record changed on both phones, **When** this phone uploads, **Then** it
   keeps both versions, shows "Needs attention", and offers "Keep this phone's" or "Keep the
   cloud's". For a workout, keeping this phone's version saves it as a new copy, so the cloud
   copy stays intact.
4. **Given** an unresolved record, **When** other records change, **Then** they keep syncing.
   Only the unresolved record waits.

---

### User Story 4 - Sign out safely (Priority: P4)

The lifter can sign out without silently losing work. (CONTRACTS sync step 8)

**Why this priority**: rare, but losing data here would break Constitution II.

**Independent Test**: with one change waiting, tap Sign out. The app explains that one change
has not uploaded and offers "Upload first" or "Discard and sign out". After the upload, sign-out
completes and the phone shows an empty device profile.

**Acceptance Scenarios**:

1. **Given** nothing pending, **When** the lifter signs out, **Then** the phone returns to the
   empty device profile, and signing back in shows the account's data again.
2. **Given** pending or unresolved changes, **When** the lifter signs out, **Then** a warning
   lists how many changes would be lost. Signing out only happens after "Discard and sign out"
   is confirmed.
3. **Given** a rest countdown is running, **When** the lifter signs out, **Then** the countdown
   is cleared.

### Edge Cases

- An active workout exists on both phones at once: both are preserved. The second one to upload
  shows "Needs attention" and must be finished or discarded explicitly (one active workout per
  account).
- A workout date is in the future in the server's view because of the phone's timezone: the
  server checks against the timezone the phone sent with the operation.
- A sign-in attempt arrives while a sync is running: the sync finishes or stops for the old
  owner first. One owner's records are never sent under another owner.
- The same email signs in on a phone that holds device data and another account's data: only
  the device data is claimed. Another account's records are never merged.
- Very long offline periods: the queue has no size limit. Upload is ordered and resumes where
  it stopped.

## Requirements *(mandatory)*

### Functional Requirements

**Accounts**

- **FR-201**: The app MUST let a lifter sign up and sign in with email and password. The first
  sign-in on a phone requires a connection (SCOPE clarification).
- **FR-202**: The app MUST validate the email format and an 8-character minimum password before
  sending, and show server errors (wrong password, existing email) in plain words.
- **FR-203**: On the first successful sign-in, the app MUST move every device-owned record and
  pending change to the account in one local transaction, exactly once (P1 clarification 2).
- **FR-204**: A previously signed-in account MUST open offline with its local data.
- **FR-205**: Sign-out MUST be blocked while changes are waiting or need attention, unless the
  lifter confirms discarding them after a warning that states the count. Sign-out clears the
  session, the rest countdown and the undo snapshot, and shows the empty device profile.
- **FR-206**: Each owner's records MUST be visible only while that owner is signed in. Records
  are never merged between accounts.

**Upload**

- **FR-207**: Pending changes MUST upload in local order, with one change in flight per record.
  A change is removed from the queue only after the cloud acknowledges it.
- **FR-208**: The cloud MUST apply each change atomically. It checks the owner, schema version,
  record type, the expected revision, and (for workouts) that the date is not in the future in
  the declared timezone. It then stores a new revision, a change-feed entry and a receipt.
- **FR-209**: Repeating an operation with the same id and payload MUST return the original
  receipt. The same id with a different payload MUST be rejected.
- **FR-210**: Sync MUST run when the app comes to the foreground, 2 s after a local change, on
  "Sync now", and with bounded retries while active (5 s, 15 s, 60 s).
- **FR-211**: Network or server failures MUST leave changes waiting. Expired credentials MUST
  pause sync and show "Needs sign-in". An invalid operation MUST mark only its record "Needs
  attention" with the reason.

**Download and conflicts**

- **FR-212**: The app MUST pull the account's change feed after a stored cursor, in pages. It
  applies each page and advances the cursor in one local transaction.
- **FR-213**: A remote change to a record with no local pending change MUST replace the local
  record. A remote deletion MUST remove it.
- **FR-214**: A revision conflict MUST keep both versions and show "Needs attention". The
  lifter chooses "Keep this phone's" or "Keep the cloud's". For workouts, keeping this phone's
  version saves it as a new copy. Nothing is resolved automatically.
- **FR-215**: Later changes to an unresolved record MUST wait. Other records MUST keep syncing.

**Status**

- **FR-216**: The workout screen, the summary and the account screen MUST show one of: saved on
  this device, waiting to upload, uploaded, needs sign-in, needs attention, not saved.
- **FR-217**: The account screen MUST show the signed-in email, the number of waiting changes,
  the time of the last successful sync, a "Sync now" action and the list of records that need
  attention.

**Security**

- **FR-218**: The cloud MUST deny by default. Lifters read only their own rows, and direct
  table writes are revoked from app roles. Writes go only through the checked mutation function,
  which never trusts a client-supplied owner id.
- **FR-219**: The app MUST contain only the public project URL and publishable key, read from
  build configuration. Secret keys MUST never be in the app or the repository.
- **FR-220**: A build without cloud configuration MUST say so on the account screen and keep
  working on the device. A development-only in-memory test server MUST be unreachable in release
  builds.

### Key Entities

- **Account**: an email and password identity with a stable id. It owns every synced record.
- **Cloud record**: one owner's current snapshot of a workout, routine or settings, with a
  revision and an optional deletion mark.
- **Receipt**: the cloud's answer to one operation id, kept so retries return the same result.
- **Change feed entry**: an ordered, owner-scoped notice that a record changed or was deleted.
- **Sync state (phone)**: the session, the feed cursor, the last sync time, and per-record
  conflicts holding the cloud snapshot next to the local one.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-201**: In a test with 50 pending changes and the server failing every third request, all
  50 reach the cloud exactly once and in order. The queue ends empty.
- **SC-202**: A lost acknowledgement retried 3 times produces one cloud record and one receipt.
- **SC-203**: A second account can read none of the first account's cloud records.
- **SC-204**: A revision conflict on a workout, a routine and settings each keeps both versions
  until a choice is made. Choosing leaves the phone and cloud identical after one sync.
- **SC-205**: Signing up with device data present uploads every device record. The device
  profile is empty afterwards.
- **SC-206**: A recorded set shows "Waiting to upload" within 1 s while offline, and "Uploaded"
  within 5 s of the server becoming reachable while the app is active.

## Assumptions

- The cloud is a Supabase project (Auth, Postgres, RLS, RPC), as the design selected. Creating
  or restoring a project and entering its URL and key are owner actions outside this slice. The
  migration and an `.env.example` with placeholders are delivered. Live verification against a
  real project is reported as not verified until a project is configured.
- Password reset, email confirmation flows and account deletion are out of scope. If the
  project requires email confirmation, the app shows "Check your email to confirm, then sign in".
- Custom exercises, goals, bodyweight and reminders sync in later slices, using the same record
  table with new record types.
- Background sync while iOS has suspended the app is not promised (SCOPE).
