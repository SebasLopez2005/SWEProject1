// T016 — units for data-model.md set_row.actual_load_tenths, set_row.actual_unit and
// settings.unit (FR-029, Constitution IV). Loads are stored as integer tenths of the entered unit.
import type { Unit } from './types';

export const LB_PER_KG = 2.20462;
export const KG_PER_LB = 1 / LB_PER_KG;
export const MAX_LOAD_TENTHS = 9999;

/** Parses typed text ("62.5", "60,5") into tenths; null when empty or malformed. */
export function parseLoad(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^\d{1,4}(\.\d)?$/.test(t)) return null;
  return Math.round(Number(t) * 10);
}

export function formatTenths(tenths: number): string {
  return tenths % 10 === 0 ? String(tenths / 10) : (tenths / 10).toFixed(1);
}

/** The stored load expressed in another unit, unrounded (for display and sums). */
export function toUnit(tenths: number, from: Unit, to: Unit): number {
  const value = tenths / 10;
  if (from === to) return value;
  return from === 'kg' ? value * LB_PER_KG : value * KG_PER_LB;
}

export function roundOne(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/** "132.3 lb": a stored load shown in the display unit, rounded to one decimal. */
export function formatWeight(tenths: number, from: Unit, display: Unit): string {
  return `${roundOne(toUnit(tenths, from, display))} ${display}`;
}

/** Convert on a row (FR-031): one rounding to tenths of the new unit, then clamped. */
export function convertTenths(tenths: number, from: Unit, to: Unit): number {
  return Math.min(MAX_LOAD_TENTHS, Math.round(toUnit(tenths, from, to) * 10));
}

export type WeightedSet = { loadTenths: number; unit: Unit; reps: number };

/** Weighted volume (load × reps) in the display unit, summed unrounded (FR-010). */
export function sumWeighted(sets: readonly WeightedSet[], display: Unit): number {
  return sets.reduce((total, s) => total + toUnit(s.loadTenths, s.unit, display) * s.reps, 0);
}
