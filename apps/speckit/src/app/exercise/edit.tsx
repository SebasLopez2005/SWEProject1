// T220 — create or edit a custom exercise: name, how it is logged (locked after use) and
// optional muscles (FR-309, FR-310, FR-312, TR-06).
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ALL_MUSCLES } from '../../domain/muscles';
import type { LoggingType } from '../../domain/types';
import { useSession } from '../../state/session';
import { cap } from '../../ui/Chips';
import { AppText, Banner, Button, Card, Screen, SectionHeader, Segmented, useTextScale } from '../../ui/kit';
import { colors, MIN_TARGET, radius, space, typeScale } from '../../ui/theme';

type Role = 'none' | 'primary' | 'secondary';

export default function EditExercise() {
  const { id, name: initialName } = useLocalSearchParams<{ id?: string; name?: string }>();
  const { repo } = useSession();
  const scale = useTextScale();
  const [name, setName] = useState(initialName ?? '');
  const [type, setType] = useState<LoggingType>('weight_reps');
  const [roles, setRoles] = useState<Record<string, Role>>({});
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    repo.getExercise(id).then((ex) => {
      setName(ex.name);
      setType(ex.loggingType);
      setLocked(!!ex.everUsed);
      const r: Record<string, Role> = {};
      ex.secondaryMuscles.forEach((m) => (r[m] = 'secondary'));
      ex.primaryMuscles.forEach((m) => (r[m] = 'primary'));
      setRoles(r);
    });
  }, [id, repo]);

  const cycle = (m: string) => setRoles((r) => ({ ...r, [m]: r[m] === 'primary' ? 'secondary' : r[m] === 'secondary' ? 'none' : 'primary' }));

  const save = async () => {
    try {
      setError(null);
      const primary = Object.keys(roles).filter((m) => roles[m] === 'primary');
      const secondary = Object.keys(roles).filter((m) => roles[m] === 'secondary');
      const ex = await repo.saveCustomExercise({ id, name, loggingType: type, primaryMuscles: primary, secondaryMuscles: secondary });
      if (id) router.back();
      else router.replace(`/exercise/${ex.id}` as never);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Edit exercise' : 'New exercise', headerBackTitle: 'Back' }} />
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Card>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Name, e.g. Tempo Goblet Squat"
          placeholderTextColor={colors.faint}
          maxLength={60}
          keyboardAppearance="dark"
          accessibilityLabel="Exercise name"
          allowFontScaling={false}
          style={{ minHeight: MIN_TARGET, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, color: colors.text, paddingHorizontal: space.md, fontSize: typeScale.body.size * scale }}
        />
        <AppText variant="secondary" color={colors.muted}>
          How it is logged
        </AppText>
        <View pointerEvents={locked ? 'none' : 'auto'} style={{ opacity: locked ? 0.5 : 1 }}>
          <Segmented
            accessibilityLabel="How it is logged"
            options={[
              { value: 'weight_reps', label: 'Weight & reps' },
              { value: 'reps', label: 'Reps' },
              { value: 'seconds', label: 'Seconds' },
            ]}
            value={type}
            onChange={setType}
          />
        </View>
        {locked ? (
          <AppText variant="caption" color={colors.faint}>
            Locked: this exercise already has recorded sets.
          </AppText>
        ) : null}
      </Card>
      <SectionHeader title="Muscles (optional)" />
      <AppText variant="secondary" color={colors.muted}>
        Tap once for main, twice for also worked, three times to clear.
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {ALL_MUSCLES.map((m) => {
          const role = roles[m] ?? 'none';
          return (
            <Pressable
              key={m}
              onPress={() => cycle(m)}
              accessibilityRole="button"
              accessibilityLabel={`${cap(m)}: ${role === 'none' ? 'not worked' : role === 'primary' ? 'main muscle' : 'also worked'}`}
              hitSlop={{ top: 5, bottom: 5 }}
              style={{
                minHeight: 34,
                paddingHorizontal: space.md,
                borderRadius: radius.pill,
                justifyContent: 'center',
                backgroundColor: role === 'primary' ? colors.accent : role === 'secondary' ? colors.accentSoft : colors.surfaceRaised,
                borderWidth: role === 'secondary' ? 1 : 0,
                borderColor: colors.accent,
              }}
            >
              <AppText variant="secondary" weight="600" color={role === 'primary' ? colors.onAccent : role === 'secondary' ? colors.accent : colors.muted}>
                {cap(m)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <Button title="Save exercise" onPress={() => void save()} style={{ marginTop: space.md }} />
    </Screen>
  );
}
