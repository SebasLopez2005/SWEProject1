// T022 — theme tokens (UI-01) and a compact iOS type scale multiplied by data-model.md
// settings.text_scale (research R10, FR-032).

export const colors = {
  canvas: '#101012',
  surface: '#1B1B1F',
  surfaceRaised: '#25252B',
  surfacePressed: '#2E2E35',
  separator: '#2F2F36',
  text: '#F4F1EA',
  muted: '#A6A198',
  faint: '#716D66',
  accent: '#E2C48E',
  accentSoft: 'rgba(226, 196, 142, 0.16)',
  onAccent: '#1C160B',
  success: '#7FC79C',
  successSoft: 'rgba(127, 199, 156, 0.14)',
  danger: '#F07A6A',
  dangerSoft: 'rgba(240, 122, 106, 0.14)',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Base sizes at 100 % text (UI-04 compact density). */
export const typeScale = {
  title: { size: 20, line: 25, weight: '700' as const },
  headline: { size: 17, line: 22, weight: '600' as const },
  body: { size: 15, line: 20, weight: '400' as const },
  secondary: { size: 13, line: 18, weight: '400' as const },
  caption: { size: 11.5, line: 15, weight: '500' as const },
};

export type TypeVariant = keyof typeof typeScale;

/** Minimum touch target in points (FR-032). */
export const MIN_TARGET = 44;
