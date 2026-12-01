// T039 — one exercise in the active workout: "Last time" (FR-007), recorded rows, a draft row
// prefilled with the next suggestion (FR-006), and remove-exercise with confirmation (FR-008).
import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { formatShortDate } from '../domain/dates';
import { prefillPlanned } from '../domain/prefill';
import { formatLoad, otherUnit } from '../domain/format';
import { formatTenths, formatWeight } from '../domain/units';
import type { Actuals, Unit } from '../domain/types';
import { RepositoryError, type EntryView, type PreviousPerformance } from '../data/repository';
import { useSession } from '../state/session';
import { describeTarget } from './describe';
import { AppText, Card, confirm } from './kit';
import { SetRow, valuesFrom, type RowValues } from './SetRow';
import { colors, MIN_TARGET, space } from './theme';

export function errorText(e: unknown): string {
  if (e instanceof RepositoryError) return `${e.field ?? e.code.toLowerCase()}|${e.message}`;
  return `storage|Not saved. Your values are still here; try again.`;
}

function describeSet(
  s: { actualLoadTenths: number | null; actualUnit: Unit | null; actualReps: number | null; actualSeconds: number | null },
  type: EntryView['exercise']['loggingType'],
  display: Unit,
  showEquivalent: boolean,
) {
  if (type === 'weight_reps') {
    const w = s.actualUnit ? formatLoad(s.actualLoadTenths ?? 0, s.actualUnit, display, showEquivalent) : formatTenths(s.actualLoadTenths ?? 0);
    return `${w} × ${s.actualReps}`;
  }
  if (type === 'reps') return `${s.actualReps} reps`;
  return `${s.actualSeconds} s`;
}

export function EntryCard({ workoutId, entry, onChanged, finished = false }: { workoutId: string; entry: EntryView; onChanged: () => void; finished?: boolean }) {
  const undoNote = finished ? 'This cannot be undone.' : 'You can undo right after.';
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

  const other: Unit = otherUnit(entry.unit);
  const display: Unit = settings.unit ?? entry.unit;
  const lastTime = useMemo(() => {
    if (previous === undefined) return null;
    if (previous === null) return 'No previous record';
    return `Last time · ${formatShortDate(previous.date)}: ${previous.sets.map((s) => describeSet(s, type, display, settings.showEquivalent)).join(', ')}`;
  }, [previous, type, display, settings.showEquivalent]);

  const changeUnit = async (unit: Unit) => {
    try {
      await repo.setEntryUnit(entry.id, unit);
    } catch (e) {
      Alert.alert('Not saved', e instanceof Error ? e.message : 'Try again.');
    }
    onChanged();
  };

  // Planned rows start from their target (clarification 1); an undone row keeps its last values.
  const plannedInitial = useMemo(() => {
    const latest = previous?.sets.length ? previous.sets[previous.sets.length - 1] : null;
    const map = new Map<string, RowValues>();
    for (const s of entry.sets) {
      if (s.state !== 'pending') continue;
      const hasDraft = s.actualReps != null || s.actualSeconds != null || s.actualLoadTenths != null;
      map.set(
        s.id,
        hasDraft
          ? valuesFrom({ loadTenths: s.actualLoadTenths, reps: s.actualReps, seconds: s.actualSeconds, rir: s.actualRir })
          : valuesFrom(prefillPlanned({ loggingType: type, entryUnit: entry.unit, target: s, latestPrevious: latest })),
      );
    }
    return map;
  }, [entry.sets, entry.unit, previous, type]);
  const hasPending = entry.sets.some((s) => s.state === 'pending');

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (e) {
      Alert.alert('Not saved', e instanceof Error ? e.message : 'Try again.');
    }
    onChanged();
  };

  const record = async (setId: string | null, actuals: Actuals, pending = false) => {
    try {
      if (setId && pending) await repo.recordSet(entry.id, setId, actuals);
      else if (setId) await repo.editSet(setId, actuals);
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
      doneCount ? `Its ${doneCount} recorded ${doneCount === 1 ? 'set' : 'sets'} will be removed. ${undoNote}` : undoNote,
      'Remove',
      () => act(() => repo.deleteEntry(entry.id)),
    );

  const deleteSet = (setId: string, n: number | string) =>
    confirm(`Delete set ${n}?`, undoNote, 'Delete', () => act(() => repo.deleteSet(setId)));

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Pressable
            onPress={() => router.push(`/exercise/${entry.exercise.id}` as Href)}
            accessibilityRole="link"
            accessibilityLabel={`${entry.exercise.name}. How to perform and history`}
          >
            <AppText variant="headline">{entry.exercise.name}</AppText>
          </Pressable>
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
      {entry.sets.map((s, i) => {
        // P5 FR-512: warm-ups show "W" and working sets are numbered on their own.
        const warm = s.phase === 'warmup';
        const n = warm ? entry.sets.slice(0, i + 1).filter((x) => x.phase === 'warmup').length : entry.sets.slice(0, i + 1).filter((x) => x.phase !== 'warmup').length;
        return (
        <SetRow
          key={s.id}
          number={warm ? 'W' : n}
          name={warm ? `Warm-up ${n}` : undefined}
          loggingType={type}
          unit={entry.unit}
          set={s}
          weight={type === 'weight_reps' && s.actualLoadTenths != null && s.actualUnit ? formatWeight(s.actualLoadTenths, s.actualUnit, display) : null}
          equivalent={
            type === 'weight_reps' && settings.showEquivalent && s.actualLoadTenths != null && s.actualUnit
              ? `(${formatWeight(s.actualLoadTenths, s.actualUnit, otherUnit(display))})`
              : null
          }
          onUnitChange={type === 'weight_reps' && s.state === 'pending' ? changeUnit : undefined}
          initial={plannedInitial.get(s.id)}
          target={describeTarget(s, type)}
          onRecord={(a) => record(s.id, a, s.state === 'pending')}
          onDelete={() => deleteSet(s.id, n)}
          onSkip={() => act(() => repo.skipSet(s.id))}
          onUnskip={() => act(() => repo.unskipSet(s.id))}
          onUndo={entry.planned ? () => act(() => repo.undoSet(s.id)) : undefined}
        />
        );
      })}
      {/* Extra sets (FR-023): an ad hoc draft row once no planned row is waiting. */}
      {!hasPending ? (
        <SetRow
          key={`draft-${entry.sets.length}`}
          number={entry.sets.filter((x) => x.phase !== 'warmup').length + 1}
          loggingType={type}
          unit={entry.unit}
          set={null}
          initial={suggestion}
          onUnitChange={type === 'weight_reps' ? changeUnit : undefined}
          onRecord={(a) => record(null, a)}
        />
      ) : null}
      {type === 'weight_reps' && settings.showEquivalent && suggestion?.load && !hasPending ? (
        <AppText variant="caption" color={colors.faint} style={{ marginLeft: 30 }}>
          Entering in {entry.unit}. {suggestion.load} {entry.unit} ={' '}
          {formatWeight(Math.round(Number(suggestion.load) * 10), entry.unit, other)}
        </AppText>
      ) : null}
      {!finished ? (
        <Pressable
          onPress={() => act(() => repo.addWarmupSet(entry.id))}
          accessibilityRole="button"
          accessibilityLabel={`Add a warm-up set to ${entry.exercise.name}. Warm-ups don't count as working sets.`}
          style={{ minHeight: MIN_TARGET, justifyContent: 'center', alignSelf: 'flex-start' }}
        >
          <AppText variant="secondary" color={colors.accent}>
            + Warm-up set
          </AppText>
        </Pressable>
      ) : null}
    </Card>
  );
}
