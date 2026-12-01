// T066 — weight display in the preferred unit with the optional equivalent (FR-030) and the
// per-row unit switch, Convert vs Keep (FR-031).
import { describe, expect, it } from 'vitest';
import { formatLoad, switchRowLoad } from '../../src/domain/format';

describe('formatLoad', () => {
  it('shows the stored unit first with the equivalent when the preference matches', () => {
    expect(formatLoad(600, 'kg', 'kg', true)).toBe('60 kg (132.3 lb)');
    expect(formatLoad(600, 'kg', 'kg', false)).toBe('60 kg');
  });
  it('shows the preferred unit first when it differs from the stored one', () => {
    expect(formatLoad(600, 'kg', 'lb', true)).toBe('132.3 lb (60 kg)');
    expect(formatLoad(600, 'kg', 'lb', false)).toBe('132.3 lb');
    expect(formatLoad(1350, 'lb', 'kg', true)).toBe('61.2 kg (135 lb)');
  });
});

describe('switchRowLoad', () => {
  it('Convert recalculates the typed number into the new unit', () => {
    expect(switchRowLoad('60', 'kg', 'lb', 'convert')).toBe('132.3');
    expect(switchRowLoad('135', 'lb', 'kg', 'convert')).toBe('61.2');
  });
  it('Keep keeps the typed number and only changes its unit', () => {
    expect(switchRowLoad('60', 'kg', 'lb', 'keep')).toBe('60');
  });
  it('leaves empty or malformed text alone', () => {
    expect(switchRowLoad('', 'kg', 'lb', 'convert')).toBe('');
    expect(switchRowLoad('abc', 'kg', 'lb', 'convert')).toBe('abc');
  });
  it('round-trips within one decimal', () => {
    expect(switchRowLoad(switchRowLoad('60', 'kg', 'lb', 'convert'), 'lb', 'kg', 'convert')).toBe('60');
  });
});
