// T222 — catalog muscle names → body-figure regions (research R29). Pure, so it is tested
// without React Native. Muscles with no region are listed in text only.

export type FigureSlug =
  | 'abs' | 'adductors' | 'biceps' | 'calves' | 'chest' | 'deltoids' | 'forearm' | 'gluteal' | 'hamstring'
  | 'lower-back' | 'neck' | 'obliques' | 'quadriceps' | 'trapezius' | 'triceps' | 'upper-back';

export const MUSCLE_TO_SLUGS: Record<string, FigureSlug[]> = {
  abdominals: ['abs', 'obliques'],
  abductors: [],
  adductors: ['adductors'],
  biceps: ['biceps'],
  calves: ['calves'],
  chest: ['chest'],
  forearms: ['forearm'],
  glutes: ['gluteal'],
  hamstrings: ['hamstring'],
  lats: ['upper-back'],
  'lower back': ['lower-back'],
  'middle back': ['upper-back'],
  neck: ['neck'],
  quadriceps: ['quadriceps'],
  shoulders: ['deltoids'],
  traps: ['trapezius'],
  triceps: ['triceps'],
};

export const ALL_MUSCLES = Object.keys(MUSCLE_TO_SLUGS);

/** Plain names for figure regions (P4 muscle map list and tap details). */
export const SLUG_LABEL: Record<FigureSlug, string> = {
  abs: 'Abs',
  adductors: 'Adductors',
  biceps: 'Biceps',
  calves: 'Calves',
  chest: 'Chest',
  deltoids: 'Shoulders',
  forearm: 'Forearms',
  gluteal: 'Glutes',
  hamstring: 'Hamstrings',
  'lower-back': 'Lower back',
  neck: 'Neck',
  obliques: 'Obliques',
  quadriceps: 'Quadriceps',
  trapezius: 'Traps',
  triceps: 'Triceps',
  'upper-back': 'Upper back (lats and middle back)',
};

/** Primary regions are intensity 2, secondary 1; a region keeps its strongest intensity. */
export function figureData(primary: readonly string[], secondary: readonly string[]): { slug: FigureSlug; intensity: 1 | 2 }[] {
  const out = new Map<FigureSlug, 1 | 2>();
  for (const m of secondary) for (const s of MUSCLE_TO_SLUGS[m] ?? []) if (!out.has(s)) out.set(s, 1);
  for (const m of primary) for (const s of MUSCLE_TO_SLUGS[m] ?? []) out.set(s, 2);
  return [...out.entries()].map(([slug, intensity]) => ({ slug, intensity }));
}

/** Plain-text alternative for screen readers and for muscles the figure cannot show. */
export function muscleSummary(primary: readonly string[], secondary: readonly string[]): string {
  const cap = (m: string) => m.charAt(0).toUpperCase() + m.slice(1);
  const parts: string[] = [];
  if (primary.length) parts.push(`Main: ${primary.map(cap).join(', ')}`);
  const sec = secondary.filter((m) => !primary.includes(m));
  if (sec.length) parts.push(`Also: ${sec.map(cap).join(', ')}`);
  return parts.join('. ') || 'No muscles listed';
}
