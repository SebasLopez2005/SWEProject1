// T411 — optional bodyweight log, trend and target (FR-503, FR-504, TR-11, research R39).
import { useState } from 'react';
import { View } from 'react-native';
import { addDays, formatDayDate, formatShortDate, todayLocal } from '../../../domain/dates';
import type { Unit } from '../../../domain/types';
import { formatWeight, parseLoad, toUnit } from '../../../domain/units';
import type { BodyweightReading } from '../../../data/p5';
import { useScoped, useSession } from '../../../state/session';
import { DataTable } from '../../../ui/charts/DataTable';
import { LineChart } from '../../../ui/charts/LineChart';
import { AppText, Banner, Button, Card, confirm, NumberField, Screen, SectionHeader, Segmented } from '../../../ui/kit';
import { fmtNumber } from '../../../ui/progressFormat';
import { colors, space } from '../../../ui/theme';

export default function Bodyweight() {
  const { repo, settings } = useSession();
  const display: Unit = settings.unit ?? 'kg';
  const today = todayLocal();
  const { data } = useScoped<BodyweightReading[]>(['bodyweight'], () => repo.listBodyweight());
  const [editing, setEditing] = useState<string | null>(null);
  const [date, setDate] = useState(today);
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState<Unit>(display);
  const [point, setPoint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [targetText, setTargetText] = useState(settings.bodyweightTarget ? String(settings.bodyweightTarget.loadTenths / 10) : '');

  const readings = data ?? [];
  const points = readings.map((r) => ({
    key: r.id,
    value: toUnit(r.loadTenths, r.unit, display),
    label: formatShortDate(r.date),
    a11y: `${formatDayDate(r.date)}, ${formatWeight(r.loadTenths, r.unit, display)}`,
  }));
  const selected = readings.find((r) => r.id === point);
  const target = settings.bodyweightTarget;

  const save = async () => {
    try {
      const tenths = parseLoad(value);
      if (tenths == null || tenths < 1) throw new Error('Enter a weight, like 80 or 176.5.');
      await repo.saveBodyweight({ id: editing ?? undefined, date, loadTenths: tenths, unit });
      setEditing(null);
      setValue('');
      setDate(today);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved.');
    }
  };

  const saveTarget = async (clear = false) => {
    try {
      const tenths = clear ? null : parseLoad(targetText);
      if (!clear && (tenths == null || tenths < 1)) throw new Error('Enter a target weight.');
      await repo.updateSettings({ bodyweightTarget: clear || tenths == null ? null : { loadTenths: tenths, unit: display, date: target?.date ?? null } });
      if (clear) setTargetText('');
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved.');
    }
  };

  return (
    <Screen>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <AppText variant="secondary" color={colors.muted}>
        Optional. Nothing else in the app needs your bodyweight.
      </AppText>

      <Card>
        <AppText weight="600">{editing ? 'Edit reading' : 'Add a reading'}</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Button title="‹" variant="secondary" compact onPress={() => setDate(addDays(date, -1))} accessibilityLabel="One day earlier" />
          <AppText weight="600" style={{ flex: 1, textAlign: 'center' }}>
            {formatDayDate(date)}
          </AppText>
          <Button title="›" variant="secondary" compact disabled={date >= today} onPress={() => setDate(addDays(date, 1))} accessibilityLabel="One day later" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
          <NumberField value={value} onChangeText={setValue} decimal width={96} placeholder={display === 'kg' ? '80' : '176'} accessibilityLabel="Bodyweight" />
          <View style={{ flex: 1, minWidth: 140 }}>
            <Segmented accessibilityLabel="Unit for this reading" options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={unit} onChange={setUnit} />
          </View>
        </View>
        <Button title={editing ? 'Save changes' : 'Add reading'} onPress={() => void save()} />
        {editing ? <Button title="Cancel" variant="ghost" compact onPress={() => (setEditing(null), setValue(''), setDate(today))} /> : null}
      </Card>

      <SectionHeader title={`Trend (${display})`} />
      <Card>
        {points.length ? <LineChart points={points} selected={point} onSelect={setPoint} axisLabel="Bodyweight" height={180} /> : null}
        <AppText variant="secondary">
          {readings.length === 0
            ? 'No readings yet.'
            : readings.length === 1
              ? 'Two readings are needed to show a trend.'
              : `${formatWeight(readings[0].loadTenths, readings[0].unit, display)} on ${formatShortDate(readings[0].date)} → ${formatWeight(readings[readings.length - 1].loadTenths, readings[readings.length - 1].unit, display)} on ${formatShortDate(readings[readings.length - 1].date)}.`}
          {target ? ` Target: ${formatWeight(target.loadTenths, target.unit, display)}${target.date ? ` by ${formatDayDate(target.date)}` : ''}.` : ''}
        </AppText>
        {selected ? (
          <View style={{ gap: space.sm }}>
            <AppText weight="600">
              {formatDayDate(selected.date)} · {formatWeight(selected.loadTenths, selected.unit, selected.unit)}
              {selected.unit !== display ? ` (${formatWeight(selected.loadTenths, selected.unit, display)})` : ''}
            </AppText>
            <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
              <Button
                title="Edit"
                variant="secondary"
                compact
                onPress={() => {
                  setEditing(selected.id);
                  setDate(selected.date);
                  setValue(String(selected.loadTenths / 10));
                  setUnit(selected.unit);
                }}
              />
              <Button
                title="Delete"
                variant="danger"
                compact
                onPress={() => confirm('Delete this reading?', `${formatDayDate(selected.date)}, ${formatWeight(selected.loadTenths, selected.unit, selected.unit)}.`, 'Delete', () => void repo.deleteBodyweight(selected.id).then(() => setPoint(null)))}
              />
            </View>
          </View>
        ) : readings.length ? (
          <AppText variant="caption" color={colors.faint}>
            Tap a point to edit or delete it.
          </AppText>
        ) : null}
        {readings.length ? (
          <DataTable
            title="Bodyweight"
            columns={['Date', `Weight (as entered, ${display})`]}
            rows={[...readings].reverse().map((r) => [formatDayDate(r.date), `${formatWeight(r.loadTenths, r.unit, r.unit)}${r.unit !== display ? ` (${fmtNumber(toUnit(r.loadTenths, r.unit, display))} ${display})` : ''}`])}
          />
        ) : null}
      </Card>

      <SectionHeader title="Target (optional)" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <AppText style={{ flex: 1 }}>Target weight ({display})</AppText>
          <NumberField value={targetText} onChangeText={setTargetText} decimal width={96} accessibilityLabel="Target bodyweight" />
        </View>
        {target ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <AppText style={{ flex: 1 }}>{target.date ? `By ${formatDayDate(target.date)}` : 'No date'}</AppText>
            <Button
              title={target.date ? '+1 week' : 'Add date'}
              variant="secondary"
              compact
              onPress={() => void repo.updateSettings({ bodyweightTarget: { ...target, date: target.date ? addDays(target.date, 7) : addDays(today, 56) } })}
            />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          <Button title="Save target" variant="secondary" compact onPress={() => void saveTarget()} />
          {target ? <Button title="Remove target" variant="ghost" compact onPress={() => void saveTarget(true)} /> : null}
        </View>
      </Card>
    </Screen>
  );
}
