// T038 — inline set row (FR-003–FR-005, BL-06): fields for the exercise's logging type,
// prefilled suggestions, one check-mark to record, inline validation, and a row menu for
// recorded sets. Values stay on the row if saving fails (FR-012).
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, View } from 'react-native';
import { otherUnit, switchRowLoad } from '../domain/format';
import { formatTenths, parseLoad } from '../domain/units';
import type { Actuals, LoggingType, Unit } from '../domain/types';
import type { SetView } from '../data/repository';
import { markRecordTap } from '../state/perf';
import { AppText, NumberField, useTextScale } from './kit';
import { colors, MIN_TARGET, radius, space } from './theme';

export type RowValues = { load: string; reps: string; seconds: string; rir: string };

export function valuesFrom(v: { loadTenths?: number | null; reps?: number | null; seconds?: number | null; rir?: number | null }): RowValues {
  return {
    load: v.loadTenths != null ? formatTenths(v.loadTenths) : '',
    reps: v.reps != null ? String(v.reps) : '',
    seconds: v.seconds != null ? String(v.seconds) : '',
    rir: v.rir != null ? String(v.rir) : '',
  };
}

const intOrNull = (t: string) => (t.trim() === '' ? null : /^\d+$/.test(t.trim()) ? Number(t.trim()) : NaN);

export function toActuals(type: LoggingType, unit: Unit, v: RowValues): Actuals {
  return {
    loadTenths: type === 'weight_reps' ? (v.load.trim() === '' ? null : (parseLoad(v.load) ?? NaN)) : null,
    unit,
    reps: type === 'seconds' ? null : intOrNull(v.reps),
    seconds: type === 'seconds' ? intOrNull(v.seconds) : null,
    rir: type === 'seconds' ? null : intOrNull(v.rir),
  };
}

export function SetRow({
  number,
  name: spokenName,
  loggingType,
  unit,
  set,
  initial,
  weight,
  equivalent,
  onUnitChange,
  onRecord,
  onDelete,
  target,
  onSkip,
  onUnskip,
  onUndo,
}: {
  number: number | string;
  /** Spoken name, e.g. "Warm-up 1"; defaults to "Set N" (P5 FR-512). */
  name?: string;
  loggingType: LoggingType;
  unit: Unit;
  /** A recorded set, or null for the draft row. */
  set: SetView | null;
  /** Prefill for the draft row. */
  initial?: RowValues;
  /** "132.3 lb": a recorded load in the preferred unit (FR-028). */
  weight?: string | null;
  /** "(60 kg)" text for a recorded weighted set when the equivalent is on (FR-030). */
  equivalent?: string | null;
  /** FR-031: switches the entry's unit; the row asks Convert or Keep first. */
  onUnitChange?: (unit: Unit) => Promise<void>;
  onRecord: (actuals: Actuals) => Promise<string | null>;
  onDelete?: () => void;
  /** "Target 60 kg × 12 · RIR 1–3" for planned rows (TR-02). */
  target?: string | null;
  onSkip?: () => void;
  onUnskip?: () => void;
  onUndo?: () => void;
}) {
  const setName = spokenName ?? `Set ${number}`;
  const scale = useTextScale();
  const [editing, setEditing] = useState(set === null);
  const [values, setValues] = useState<RowValues>(initial ?? { load: '', reps: '', seconds: '', rir: '' });
  const [error, setError] = useState<{ field: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // The suggestion for a draft row arrives after it mounts; adopt it when it changes
  // (React's "adjusting state when a prop changes" pattern, no effect needed).
  // After a unit switch the lifter's Convert/Keep choice wins over a refreshed suggestion.
  const [pinned, setPinned] = useState(false);
  const [seenInitial, setSeenInitial] = useState(initial);
  if ((set === null || set.state === 'pending') && !pinned && initial && initial !== seenInitial) {
    setSeenInitial(initial);
    setValues(initial);
  }

  const wide = scale > 1.5;
  const done = set?.state === 'done' && !editing;

  const submit = async () => {
    if (busy) return;
    markRecordTap();
    setBusy(true);
    const message = await onRecord(toActuals(loggingType, unit, values));
    setBusy(false);
    if (message) {
      const [field, ...rest] = message.split('|');
      setError({ field, message: rest.join('|') || field });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      return;
    }
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (set?.state === 'done') setEditing(false);
  };

  const showMenu = (title: string, options: { label: string; destructive?: boolean; run: () => void }[]) => {
    const labels = [...options.map((o) => o.label), 'Cancel'];
    const destructiveIndex = options.findIndex((o) => o.destructive);
    const handle = (i: number) => options[i]?.run();
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: labels, destructiveButtonIndex: destructiveIndex >= 0 ? destructiveIndex : undefined, cancelButtonIndex: labels.length - 1, title },
        handle,
      );
    } else {
      Alert.alert(title, undefined, [
        ...options.map((o, i) => ({ text: o.label, style: o.destructive ? ('destructive' as const) : ('default' as const), onPress: () => handle(i) })),
        { text: 'Cancel', style: 'cancel' as const },
      ]);
    }
  };

  // FR-031: a typed number is never relabelled silently.
  const switchUnit = () => {
    if (!onUnitChange) return;
    const to = otherUnit(unit);
    const apply = async (mode: 'convert' | 'keep') => {
      const load = switchRowLoad(values.load, unit, to, mode);
      setPinned(true);
      setValues((v) => ({ ...v, load }));
      await onUnitChange(to);
    };
    if (values.load.trim() === '' || parseLoad(values.load) == null) {
      void apply('keep');
      return;
    }
    const converted = switchRowLoad(values.load, unit, to, 'convert');
    Alert.alert(`Switch to ${to}?`, `You typed ${values.load} ${unit}.`, [
      { text: `Convert to ${converted} ${to}`, onPress: () => void apply('convert') },
      { text: `Keep ${values.load} ${to}`, onPress: () => void apply('keep') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const openMenu = () =>
    showMenu(`${setName}`, [
      {
        label: 'Edit',
        run: () => {
          setValues(valuesFrom({ loadTenths: set?.actualLoadTenths, reps: set?.actualReps, seconds: set?.actualSeconds, rir: set?.actualRir }));
          setEditing(true);
        },
      },
      ...(onUndo ? [{ label: 'Mark as not done', run: onUndo }] : []),
      ...(onDelete ? [{ label: 'Delete set', destructive: true, run: onDelete }] : []),
    ]);

  const openPendingMenu = () =>
    showMenu(`${setName}`, [
      ...(onSkip ? [{ label: 'Skip this set', run: onSkip }] : []),
      ...(onDelete ? [{ label: 'Delete set', destructive: true, run: onDelete }] : []),
    ]);

  const field = (key: keyof RowValues, label: string, placeholder: string, width: number, decimal = false) => (
    <NumberField
      value={values[key]}
      onChangeText={(t) => setValues((v) => ({ ...v, [key]: t }))}
      accessibilityLabel={`${setName} ${label}`}
      placeholder={placeholder}
      decimal={decimal}
      width={width}
      invalid={error?.field === key || (key === 'load' && error?.field === 'unit')}
      returnKeyType="done"
      onSubmitEditing={submit}
    />
  );

  if (set?.state === 'skipped') {
    return (
      <Pressable
        onPress={onUnskip}
        accessibilityRole="button"
        accessibilityLabel={`${setName} skipped. Restore it.`}
        style={{ minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm, borderRadius: radius.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.separator }}
      >
        <AppText variant="secondary" color={colors.faint} tabular style={{ width: 22 }}>
          {number}
        </AppText>
        <AppText variant="secondary" color={colors.faint} style={{ flex: 1 }}>
          Skipped{target ? ` · ${target}` : ''}
        </AppText>
        <AppText variant="secondary" color={colors.accent}>
          Restore
        </AppText>
      </Pressable>
    );
  }

  if (done && set) {
    const summary =
      loggingType === 'weight_reps'
        ? `${weight ?? `${formatTenths(set.actualLoadTenths ?? 0)} ${set.actualUnit}`} × ${set.actualReps}`
        : loggingType === 'reps'
          ? `${set.actualReps} reps`
          : `${set.actualSeconds} s`;
    return (
      <Pressable
        onPress={openMenu}
        accessibilityRole="button"
        accessibilityLabel={`${setName}, ${summary}${set.actualRir != null ? `, RIR ${set.actualRir}` : ''}, recorded${target ? `, ${target}` : ''}. Opens edit and delete.`}
        style={{
          minHeight: MIN_TARGET,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingHorizontal: space.sm,
          borderRadius: radius.sm,
          backgroundColor: colors.successSoft,
        }}
      >
        <AppText variant="secondary" color={colors.muted} tabular style={{ width: 22 }}>
          {number}
        </AppText>
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.xs }}>
          <AppText tabular weight="600">
            {summary}
          </AppText>
          {equivalent ? (
            <AppText variant="secondary" color={colors.muted} tabular>
              {equivalent}
            </AppText>
          ) : null}
          {set.actualRir != null ? (
            <AppText variant="secondary" color={colors.muted}>
              RIR {set.actualRir}
            </AppText>
          ) : null}
          {target ? (
            // The plan stays visible next to what was done (TR-02).
            <AppText variant="caption" color={colors.faint} style={{ width: '100%' }}>
              {target}
            </AppText>
          ) : null}
        </View>
        <AppText color={colors.success} weight="700">
          ✓
        </AppText>
      </Pressable>
    );
  }

  return (
    <View style={{ gap: 4 }}>
      {target ? (
        <AppText variant="caption" color={colors.accent} style={{ marginLeft: 30 }} accessibilityLabel={`${setName} ${target}`}>
          {target}
        </AppText>
      ) : null}
      <View style={{ minHeight: MIN_TARGET, flexDirection: 'row', flexWrap: wide ? 'wrap' : 'nowrap', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm }}>
        {set?.state === 'pending' ? (
          <Pressable onPress={openPendingMenu} accessibilityRole="button" accessibilityLabel={`${setName} options: skip or delete`} hitSlop={11} style={{ width: 22 }}>
            <AppText variant="secondary" color={colors.accent} tabular>
              {number}
            </AppText>
          </Pressable>
        ) : (
          <AppText variant="secondary" color={colors.muted} tabular style={{ width: 22 }}>
            {number}
          </AppText>
        )}
        {loggingType === 'weight_reps' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {field('load', `weight in ${unit}`, '0', 64, true)}
            {onUnitChange ? (
              <Pressable
                onPress={switchUnit}
                accessibilityRole="button"
                accessibilityLabel={`Unit ${unit}. Switch to ${otherUnit(unit)}`}
                hitSlop={10}
                style={{ minHeight: MIN_TARGET, minWidth: 32, justifyContent: 'center', paddingHorizontal: 4, borderRadius: radius.sm }}
              >
                <AppText variant="secondary" color={colors.accent} weight="600">
                  {unit} ⇅
                </AppText>
              </Pressable>
            ) : (
              <AppText variant="secondary" color={colors.muted}>
                {unit}
              </AppText>
            )}
          </View>
        ) : null}
        {loggingType !== 'seconds' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {field('reps', 'reps', '0', 52)}
            <AppText variant="secondary" color={colors.muted}>
              reps
            </AppText>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {field('seconds', 'seconds', '0', 60)}
            <AppText variant="secondary" color={colors.muted}>
              s
            </AppText>
          </View>
        )}
        {loggingType !== 'seconds' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {field('rir', 'reps in reserve, optional', 'RIR', 44)}
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={submit}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={set && set.state === 'done' ? `Save set ${number}` : `Record set ${number}`}
          hitSlop={6}
          style={({ pressed }) => ({
            width: MIN_TARGET,
            height: MIN_TARGET - 6,
            borderRadius: radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? colors.surfacePressed : colors.accentSoft,
            borderWidth: 1,
            borderColor: colors.accent,
          })}
        >
          <AppText color={colors.accent} weight="800">
            ✓
          </AppText>
        </Pressable>
      </View>
      {error ? (
        <AppText variant="secondary" color={colors.danger} style={{ marginLeft: 30 }} accessibilityLabel={`Not recorded. ${error.message}`}>
          {error.message}
        </AppText>
      ) : null}
    </View>
  );
}
