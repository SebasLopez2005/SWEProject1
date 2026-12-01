// Shared domain types (data-model.md). Plain TypeScript so tests run without React Native.

export type Unit = 'kg' | 'lb';
export type LoggingType = 'weight_reps' | 'reps' | 'seconds';
export type SetState = 'pending' | 'done' | 'skipped';
export type RestMode = 'default' | 'custom' | 'off';
export type TextScale = 100 | 125 | 150 | 175 | 200;

export type Settings = {
  unit: Unit | null;
  showEquivalent: boolean;
  textScale: TextScale;
  defaultRestSeconds: number;
};

export type Exercise = {
  id: string;
  sourceId: string;
  name: string;
  loggingType: LoggingType;
  category: string;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string;
};

/** Values typed on a set row, before or after recording. */
export type Actuals = {
  loadTenths?: number | null;
  unit?: Unit | null;
  reps?: number | null;
  seconds?: number | null;
  rir?: number | null;
};

export type ValidationResult = { ok: true } | { ok: false; field: string; message: string };
