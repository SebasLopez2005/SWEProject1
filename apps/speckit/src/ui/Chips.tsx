// A horizontal row of single-choice filter chips (picker, library, history).
import { Pressable, ScrollView } from 'react-native';
import { AppText } from './kit';
import { colors, radius, space } from './theme';

export const MUSCLE_FILTERS = ['chest', 'shoulders', 'triceps', 'biceps', 'lats', 'middle back', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'abdominals', 'lower back', 'forearms', 'traps'];
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
  format = cap,
}: {
  options: readonly T[];
  value: T | null;
  onChange: (v: T | null) => void;
  label: string;
  format?: (v: T) => string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }} keyboardShouldPersistTaps="handled">
      {options.map((m) => {
        const on = m === value;
        return (
          <Pressable
            key={m}
            onPress={() => onChange(on ? null : m)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${label}: ${format(m)}`}
            hitSlop={{ top: 5, bottom: 5 }}
            style={{
              minHeight: 34,
              paddingHorizontal: space.md,
              borderRadius: radius.pill,
              justifyContent: 'center',
              backgroundColor: on ? colors.accent : colors.surfaceRaised,
            }}
          >
            <AppText variant="secondary" weight="600" color={on ? colors.onAccent : colors.muted}>
              {format(m)}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
