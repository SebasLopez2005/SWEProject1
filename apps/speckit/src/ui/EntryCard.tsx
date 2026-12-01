// T039 — one exercise in the active workout: "Last time" (FR-007), recorded rows, a draft row
// prefilled with the next suggestion (FR-006), and remove-exercise with confirmation (FR-008).
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { formatShortDate } from '../domain/dates';
import { formatTenths, formatWeight } from '../domain/units';
import type { Actuals, Unit } from '../domain/types';
import { RepositoryError, type EntryView, type PreviousPerformance } from '../data/repository';
import { useSession } from '../state/session';
import { AppText, Card, confirm } from './kit';
import { SetRow, valuesFrom, type RowValues } from './SetRow';
import { colors, MIN_TARGET, space } from './theme';

export function errorText(e: unknown): string {
  if (e instanceof RepositoryError) return `${e.field ?? e.code.toLowerCase()}|${e.message}`;
  return `storage|Not saved. Your values are still here; try again.`;
}

function describeSet(s: { actualLoadTenths: number | null; actualUnit: Unit | null; actualReps: number | null; actualSeconds: number | null }, type: EntryView['exercise']['loggingType']) {
  if (type === 'weight_reps') return `${formatTenths(s.actualLoadTenths ?? 0)} ${s.actualUnit} × ${s.actualReps}`;
  if (type === 'reps') return `${s.actualReps} reps`;
  return `${s.actualSeconds} s`;
}

export function EntryCard({ workoutId, entry, onChanged }: { workoutId: string; entry: EntryView; onChanged: () => void }) {
  const { repo, settings } = useSession();
  const [previous, setPrevious] = useState<PreviousPerformance | null | undefined>(undefined);
  const [suggestion, setSuggestion] = useState<RowValues | undefined>(undefined);
  const type = entry.exercise.loggingType;
  const doneCount = entry.sets.filter((s) => s.state === 'done').length;

  useEffect(() => {
    repo.previousPerformance(entry.exercise.id, workoutId).then(setPrevious);
  }, [repo, entry.exercise.id, workoutId]);

  // Refresh the draft row's suggestion whenever this entry's recorded sets change.
  useEffect(() => {
    repo.suggestSet(entry.id).then((p) => setSuggestion(valuesFrom(p)));
  }, [repo, entry.id, doneCount, entry.sets]);

  const other: Unit = entry.unit === 'kg' ? 'lb' : 'kg';
  const lastTime = useMemo(() => {
    if (previous === undefined) return null;
    if (previous === null) return 'No previous record';
    return `Last time · ${formatShortDate(previous.date)}: ${previous.sets.map((s) => describeSet(s, type)).join(', ')}`;
  }, [previous, type]);

  const record = async (setId: string | null, actuals: Actuals) => {
    try {
      if (setId) await repo.editSet(setId, actuals);
      else await repo.recordSet(entry.id, null, actuals);
      onChanged();
      return null;
    } catch (e) {
      return errorText(e);
    }
  };

  const removeEntry = () =>
    confirm(
      `Remove ${entry.exercise.name}?`,
      doneCount ? `Its ${doneCount} recorded ${doneCount === 1 ? 'set' : 'sets'} will be removed. You can undo right after.` : 'You can undo right after.',
      'Remove',
      async () => {
        await repo.deleteEntry(entry.id);
        onChanged();
      },
    );

  const deleteSet = (setId: string, n: number) =>
    confirm(`Delete set ${n}?`, 'You can undo right after.', 'Delete', async () => {
      await repo.deleteSet(setId);
      onChanged();
    });

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="headline">{entry.exercise.name}</AppText>
          {lastTime ? (
            <AppText variant="secondary" color={colors.muted} accessibilityLabel={lastTime}>
              {lastTime}
            </AppText>
          ) : null}
        </View>
        <Pressable
          onPress={removeEntry}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${entry.exercise.name}`}
          hitSlop={8}
          style={{ minWidth: MIN_TARGET, minHeight: 32, alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <AppText variant="secondary" color={colors.faint}>
            Remove
          </AppText>
        </Pressable>
      </View>
      {entry.sets.map((s, i) => (
        <SetRow
          key={s.id}
          number={i + 1}
          loggingType={type}
          unit={entry.unit}
          set={s}
          equivalent={
            type === 'weight_reps' && settings.showEquivalent && s.actualLoadTenths != null && s.actualUnit
              ? `(${formatWeight(s.actualLoadTenths, s.actualUnit, s.actualUnit === 'kg' ? 'lb' : 'kg')})`
              : null
          }
          onRecord={(a) => record(s.id, a)}
          onDelete={() => deleteSet(s.id, i + 1)}
        />
      ))}
      <SetRow
        key={`draft-${entry.sets.length}`}
        number={entry.sets.length + 1}
        loggingType={type}
        unit={entry.unit}
        set={null}
        initial={suggestion}
        onRecord={(a) => record(null, a)}
      />
      {type === 'weight_reps' && settings.showEquivalent && suggestion?.load ? (
        <AppText variant="caption" color={colors.faint} style={{ marginLeft: 30 }}>
          Entering in {entry.unit}. {suggestion.load} {entry.unit} ={' '}
          {formatWeight(Math.round(Number(suggestion.load) * 10), entry.unit, other)}
        </AppText>
      ) : null}
    </Card>
  );
}
