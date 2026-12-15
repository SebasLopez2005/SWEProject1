// Shared domain types (data-model.md). Plain TypeScript so tests run without React Native.

export type Unit = 'kg' | 'lb';
export type LoggingType = 'weight_reps' | 'reps' | 'seconds';
export type SetState = 'pending' | 'done' | 'skipped';
export type RestMode = 'default' | 'custom' | 'off';
export type TextScale = 100 | 125 | 150 | 175 | 200;

export type BodyFigure = 'male' | 'female';

export type Settings = {
  unit: Unit | null;
  showEquivalent: boolean;
  textScale: TextScale;
  defaultRestSeconds: number;
  /** P3 TR-07A: the figure used by "How to perform" and the P4 muscle map. */
  bodyFigure: BodyFigure;
  /** P5 TR-11: optional target bodyweight. */
  bodyweightTarget: { loadTenths: number; unit: Unit; date: string | null } | null;
  /** P5 TR-12: weekdays use Expo numbering, 1 = Sunday … 7 = Saturday. */
  reminders: { enabled: boolean; weekdays: number[]; time: string };
  /** P5 TR-13: local alert when the rest countdown ends. */
  restAlert: boolean;
  /** Weekly plan: Expo weekday key ("1" = Sunday) → routine id; missing days are rest days. */
  schedule: Partial<Record<'1' | '2' | '3' | '4' | '5' | '6' | '7', string>>;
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
  /** P3: custom exercises belong to one owner; archived ones are hidden from search. */
  custom?: boolean;
  archived?: boolean;
  everUsed?: boolean;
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
