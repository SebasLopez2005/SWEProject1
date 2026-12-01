// T068 — weight display (FR-030) and the per-row unit switch (FR-031). Display only: stored
// loads keep the unit they were entered in (FR-029).
import type { Unit } from './types';
import { convertTenths, formatTenths, formatWeight, parseLoad } from './units';

export const otherUnit = (u: Unit): Unit => (u === 'kg' ? 'lb' : 'kg');

/** "60 kg (132.3 lb)", or "132.3 lb (60 kg)" once the preference is lb; no brackets when off. */
export function formatLoad(tenths: number, stored: Unit, display: Unit, showEquivalent: boolean): string {
  const primary = formatWeight(tenths, stored, display);
  return showEquivalent ? `${primary} (${formatWeight(tenths, stored, otherUnit(display))})` : primary;
}

/** The typed load after switching a row's unit: Convert recalculates, Keep relabels. */
export function switchRowLoad(text: string, from: Unit, to: Unit, mode: 'convert' | 'keep'): string {
  if (mode === 'keep') return text;
  const tenths = parseLoad(text);
  return tenths == null ? text : formatTenths(convertTenths(tenths, from, to));
}
