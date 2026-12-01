// Number and value labels shared by the P4 screens (rounded only for display, Constitution IV).
import type { LoggingType, Unit } from '../domain/types';

export const fmtNumber = (n: number) => (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });

export function formatValue(v: number, type: LoggingType, unit: Unit): string {
  if (type === 'weight_reps') return `${fmtNumber(v)} ${unit}`;
  if (type === 'reps') return `${fmtNumber(v)} reps`;
  return `${fmtNumber(v)} s`;
}
