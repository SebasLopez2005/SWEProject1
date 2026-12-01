// One exercise in a list (picker, library) with an optional "How to perform" button (FR-318).
import { Pressable, View } from 'react-native';
import type { Exercise } from '../domain/types';
import { AppText } from './kit';
import { colors, MIN_TARGET, space } from './theme';

export const TYPE_LABEL: Record<Exercise['loggingType'], string> = { weight_reps: 'Weight & reps', reps: 'Reps only', seconds: 'Seconds' };

export function ExerciseRow({ item, onPress, onInfo, actionLabel }: { item: Exercise; onPress: () => void; onInfo?: () => void; actionLabel: string }) {
  const meta = [item.custom ? 'Custom' : null, item.archived ? 'Archived' : null, item.primaryMuscles[0], item.equipment !== 'unknown' && item.equipment !== 'other' ? item.equipment : null, TYPE_LABEL[item.loggingType]]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.5, borderBottomColor: colors.separator }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${actionLabel} ${item.name}, ${TYPE_LABEL[item.loggingType]}`}
        style={({ pressed }) => ({ flex: 1, minHeight: MIN_TARGET + 8, paddingVertical: space.sm, justifyContent: 'center', backgroundColor: pressed ? colors.surface : 'transparent' })}
      >
        <AppText>{item.name}</AppText>
        <AppText variant="secondary" color={colors.muted}>
          {meta}
        </AppText>
      </Pressable>
      {onInfo ? (
        <Pressable
          onPress={onInfo}
          accessibilityRole="button"
          accessibilityLabel={`How to perform ${item.name}`}
          hitSlop={6}
          style={{ width: MIN_TARGET, height: MIN_TARGET, alignItems: 'center', justifyContent: 'center' }}
        >
          <AppText color={colors.accent} weight="700">
            ⓘ
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
