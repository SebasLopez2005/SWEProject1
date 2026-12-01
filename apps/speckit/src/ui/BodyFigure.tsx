// T222 — anatomical front and back figure with the exercise's muscles (TR-06A, TR-07A, R29).
// Always paired with a text list so the information never depends on the drawing (FR-319).
import { View } from 'react-native';
import Body from 'react-native-body-highlighter';
import { figureData, muscleSummary } from '../domain/muscles';
import type { BodyFigure as Figure } from '../domain/types';
import { AppText, Segmented, useTextScale } from './kit';
import { colors, space } from './theme';

export function BodyFigure({
  primary,
  secondary,
  figure,
  onFigureChange,
}: {
  primary: readonly string[];
  secondary: readonly string[];
  figure: Figure;
  onFigureChange?: (f: Figure) => void;
}) {
  const scale = useTextScale();
  const data = figureData(primary, secondary);
  const size = scale > 1.5 ? 0.62 : 0.72;
  return (
    <View style={{ gap: space.sm }}>
      {onFigureChange ? (
        <Segmented
          accessibilityLabel="Body figure"
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
          ]}
          value={figure}
          onChange={onFigureChange}
        />
      ) : null}
      <View
        style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm }}
        accessible
        accessibilityLabel={`Muscle figure. ${muscleSummary(primary, secondary)}`}
      >
        {(['front', 'back'] as const).map((side) => (
          <View key={side} style={{ alignItems: 'center' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Body data={data} side={side} gender={figure} scale={size} colors={['#8C7550', colors.accent]} defaultFill="#3a3a40" border="none" />
            <AppText variant="caption" color={colors.faint}>
              {side === 'front' ? 'Front' : 'Back'}
            </AppText>
          </View>
        ))}
      </View>
      <AppText variant="secondary" color={colors.muted}>
        {muscleSummary(primary, secondary)}
      </AppText>
    </View>
  );
}
