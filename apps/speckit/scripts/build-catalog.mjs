// T005 — build the bundled exercise catalog (research R6, Constitution I).
// Downloads the pinned Free Exercise DB revision, refuses to continue if the SHA-256 differs,
// maps each record to a logging type, and writes assets/catalog/exercises.json.
// Usage: npm run catalog:build
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REVISION = 'f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5';
const SHA256 = '5bb747e3fc658f095a60dcbf6d53c96627acdcc6ffb6fffde86f7e26995d40bf';
const SOURCE_URL = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${REVISION}/dist/exercises.json`;
// Fixed namespace for UUID v5 catalog IDs (research R4). Never change it: stored workouts
// reference these IDs.
const NAMESPACE = '6f1d3a52-8c4e-4b8a-9d2e-3c7b5a1e0f42';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'catalog', 'exercises.json');

/** Reviewed exceptions to the logging-type rule, keyed by source ID. */
const OVERRIDES = {
  // Weighted variants of bodyweight movements still log load and reps.
  Weighted_Pull_Ups: 'weight_reps',
  // Isometric holds that the name rule would miss.
  Superman: 'seconds',
  // A repetition movement whose name contains "plank".
  Push_Up_to_Side_Plank: 'reps',
};

// "hang" is deliberately absent: it matches Olympic lifts such as Hang Clean.
const SECONDS_NAME = /\b(plank|hold|wall sit|l-sit)\b/i;

export function loggingType(record) {
  if (OVERRIDES[record.id]) return OVERRIDES[record.id];
  if (record.category === 'stretching' || SECONDS_NAME.test(record.name)) return 'seconds';
  if (!record.equipment || record.equipment === 'body only') return 'reps';
  return 'weight_reps';
}

export function uuidV5(name, namespace = NAMESPACE) {
  const ns = Buffer.from(namespace.replace(/-/g, ''), 'hex');
  const hash = createHash('sha1').update(Buffer.concat([ns, Buffer.from(name, 'utf8')])).digest();
  const b = hash.subarray(0, 16);
  b[6] = (b[6] & 0x0f) | 0x50;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

async function main() {
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  const raw = Buffer.from(await res.arrayBuffer());
  const digest = createHash('sha256').update(raw).digest('hex');
  if (digest !== SHA256) throw new Error(`SHA-256 mismatch: expected ${SHA256}, got ${digest}`);

  const records = JSON.parse(raw.toString('utf8'));
  const exercises = records
    .map((r) => ({
      id: uuidV5(r.id),
      sourceId: r.id,
      name: r.name.trim(),
      loggingType: loggingType(r),
      category: r.category ?? 'unknown',
      equipment: r.equipment ?? 'unknown',
      primaryMuscles: r.primaryMuscles ?? [],
      secondaryMuscles: r.secondaryMuscles ?? [],
      instructions: (r.instructions ?? []).join('\n'),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const ids = new Set(exercises.map((e) => e.id));
  if (ids.size !== exercises.length) throw new Error('Duplicate catalog IDs');

  const counts = exercises.reduce((acc, e) => ({ ...acc, [e.loggingType]: (acc[e.loggingType] ?? 0) + 1 }), {});
  const catalog = {
    source: 'Free Exercise DB (Unlicense), https://github.com/yuhonas/free-exercise-db',
    revision: REVISION,
    sha256: SHA256,
    count: exercises.length,
    exercises,
  };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(catalog));
  console.log(`Wrote ${exercises.length} exercises to ${OUT}`, counts);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
