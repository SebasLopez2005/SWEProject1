// T049 — Routines tab (FR-019): list with an exercise summary, create, open to edit.
import { router } from 'expo-router';
import { View } from 'react-native';
import { useScoped, useSession } from '../../../state/session';
import { describeItem } from '../../../ui/describe';
import { AppText, Button, Group, ListRow, Screen } from '../../../ui/kit';
import { colors, space } from '../../../ui/theme';

export default function Routines() {
  const { repo } = useSession();
  const { data: routines } = useScoped(['routines', 'exercises'], () => repo.listRoutines());

  return (
    <Screen>
      <Button title="New routine" onPress={() => router.push({ pathname: '/routine/[id]', params: { id: 'new' } })} />
      {routines && routines.length === 0 ? (
        <View style={{ gap: space.xs }}>
          <AppText variant="headline">No routines yet</AppText>
          <AppText color={colors.muted}>
            Plan your exercises, sets and targets once, then start them from Train. You can also save a finished workout as a routine.
          </AppText>
        </View>
      ) : null}
      {routines?.length ? (
        <Group>
          {routines.map((r) => (
            <ListRow
              key={r.id}
              title={r.name}
              subtitle={r.items.map(describeItem).join(' · ')}
              value={`${r.items.length} ${r.items.length === 1 ? 'exercise' : 'exercises'}`}
              onPress={() => router.push({ pathname: '/routine/[id]', params: { id: r.id } })}
              accessibilityLabel={`Edit ${r.name}, ${r.items.length} exercises`}
            />
          ))}
        </Group>
      ) : null}
    </Screen>
  );
}
