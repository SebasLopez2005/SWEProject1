// T026 — first-launch unit choice (FR-028). Shown while data-model.md settings.unit is null; the
// root stack's guard switches to the tabs as soon as a unit is saved.
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../../state/session';
import { AppText, Banner, Button } from '../../ui/kit';
import { colors, space } from '../../ui/theme';
import type { Unit } from '../../domain/types';

export default function UnitOnboarding() {
  const { repo } = useSession();
  const [error, setError] = useState<string | null>(null);

  const choose = async (unit: Unit) => {
    try {
      setError(null);
      await repo.updateSettings({ unit });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View style={{ flex: 1, padding: space.xl, justifyContent: 'center', gap: space.lg }}>
        <View style={{ gap: space.sm }}>
          <AppText variant="title" accessibilityLabel="Fitness and Workout Log">
            Fitness & Workout Log
          </AppText>
          <AppText color={colors.muted}>
            Which unit do your plates and machines use? You can change it later in Settings, and you
            can still enter a single set in the other unit.
          </AppText>
        </View>
        <View style={{ gap: space.sm }}>
          <Button title="Kilograms (kg)" onPress={() => choose('kg')} accessibilityLabel="Use kilograms" />
          <Button title="Pounds (lb)" variant="secondary" onPress={() => choose('lb')} accessibilityLabel="Use pounds" />
        </View>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <AppText variant="caption" color={colors.faint}>
          Everything is saved on this phone. No account or connection is needed.
        </AppText>
      </View>
    </SafeAreaView>
  );
}
