// T069 — settings (FR-026, FR-028, FR-030, FR-032): preferred unit, show the equivalent, text
// size and default rest. Changing the unit converts what is displayed; stored sets never change.
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { seedFinishedWorkouts } from '../../../data/devSeed';
import { formatLoad } from '../../../domain/format';
import type { Settings, TextScale, Unit } from '../../../domain/types';
import { useSession } from '../../../state/session';
import { useSync } from '../../../state/sync';
import { AppText, Banner, Button, Card, Group, ListRow, Screen, SectionHeader, Segmented } from '../../../ui/kit';
import { colors, space } from '../../../ui/theme';

const SCALES: readonly TextScale[] = [100, 125, 150, 175, 200];
const REST_MIN = 15;
const REST_MAX = 600;

function formatRest(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m ? `${m}:${String(r).padStart(2, '0')} min` : `${r} s`;
}

export default function SettingsScreen() {
  const { repo, settings } = useSession();
  const sync = useSync();
  const accountSubtitle = !sync.gateway
    ? 'Cloud sync isn’t set up in this build'
    : sync.profile.ownerKind !== 'account'
      ? 'Create an account to upload your workouts'
      : sync.conflicts.length
        ? `${sync.conflicts.length} need${sync.conflicts.length === 1 ? 's' : ''} attention`
        : sync.pending
          ? `${sync.pending} waiting to upload`
          : 'Everything is uploaded';
  const [error, setError] = useState<string | null>(null);
  const unit: Unit = settings.unit ?? 'kg';
  const scaleIndex = SCALES.indexOf(settings.textScale);

  const save = async (patch: Partial<Settings>) => {
    try {
      setError(null);
      await repo.updateSettings(patch);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const seed = async () => {
    setSeeding(true);
    try {
      const n = await seedFinishedWorkouts(repo, { allow: __DEV__ });
      setSeedMessage(`Added ${n} sample workouts.`);
    } catch (e) {
      setSeedMessage(e instanceof Error ? e.message : 'Not added.');
    }
    setSeeding(false);
  };
  const stepRest = (delta: number) => save({ defaultRestSeconds: Math.min(REST_MAX, Math.max(REST_MIN, settings.defaultRestSeconds + delta)) });

  return (
    <Screen>
      {error ? <Banner tone="danger">{error}</Banner> : null}

      {/* T304: progress views live in Profile (FR-410, research R35). */}
      <SectionHeader title="Progress" />
      <Group>
        <ListRow title="Progress" subtitle="Each exercise over time and weekly volume" onPress={() => router.push('/settings/progress' as Href)} />
        <ListRow title="Muscle map" subtitle="Where you trained, from your sets" onPress={() => router.push('/settings/muscles' as Href)} />
        <ListRow title="Monthly report" subtitle="Sessions, sets, volume and new bests" onPress={() => router.push('/settings/report' as Href)} />
        <ListRow title="Goals" subtitle="Target loads for your lifts" onPress={() => router.push('/settings/goals' as Href)} />
        <ListRow title="Bodyweight" subtitle="Optional log and trend" onPress={() => router.push('/settings/bodyweight' as Href)} />
        <ListRow
          title="Weekly plan"
          subtitle={`${Object.keys(settings.schedule).length} planned ${Object.keys(settings.schedule).length === 1 ? 'day' : 'days'} a week`}
          onPress={() => router.push('/settings/schedule' as Href)}
        />
      </Group>

      <SectionHeader title="Your data and alerts" />
      <Group>
        <ListRow title="Export my data" subtitle="CSV files through the share sheet" onPress={() => router.push('/settings/export' as Href)} />
        <ListRow
          title="Reminders"
          subtitle={settings.reminders.enabled ? `${settings.reminders.weekdays.length} ${settings.reminders.weekdays.length === 1 ? 'day' : 'days'} a week` : 'Off'}
          onPress={() => router.push('/settings/reminders' as Href)}
        />
      </Group>

      <SectionHeader title="Account" />
      <Group>
        <ListRow
          title={sync.profile.ownerKind === 'account' ? (sync.profile.email ?? 'Signed in') : 'Back up and sync'}
          subtitle={accountSubtitle}
          onPress={() => router.push('/settings/account' as Href)}
          accessibilityLabel={`Account. ${accountSubtitle}`}
        />
      </Group>

      <SectionHeader title="Weight" />
      <Card>
        <AppText>Preferred unit</AppText>
        <Segmented
          accessibilityLabel="Preferred unit"
          options={[
            { value: 'kg', label: 'Kilograms' },
            { value: 'lb', label: 'Pounds' },
          ]}
          value={unit}
          onChange={(u) => save({ unit: u })}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 }}>
          <AppText style={{ flex: 1 }}>Show the other unit too</AppText>
          <Switch
            value={settings.showEquivalent}
            onValueChange={(v) => save({ showEquivalent: v })}
            trackColor={{ true: colors.accent, false: colors.surfacePressed }}
            accessibilityLabel="Show the equivalent in the other unit"
          />
        </View>
        <AppText variant="secondary" color={colors.muted} accessibilityLabel={`Example: ${formatLoad(600, 'kg', unit, settings.showEquivalent)}`}>
          A 60 kg set shows as {formatLoad(600, 'kg', unit, settings.showEquivalent)}. Sets keep the unit you entered them in.
        </AppText>
      </Card>

      <SectionHeader title="Rest timer" />
      <Card>
        <AppText>Default rest</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Button
            title="−15 s"
            variant="secondary"
            compact
            disabled={settings.defaultRestSeconds <= REST_MIN}
            onPress={() => stepRest(-15)}
            accessibilityLabel="Shorten default rest by 15 seconds"
          />
          <AppText variant="headline" tabular style={{ flex: 1, textAlign: 'center' }} accessibilityLabel={`Default rest ${settings.defaultRestSeconds} seconds`}>
            {formatRest(settings.defaultRestSeconds)}
          </AppText>
          <Button
            title="+15 s"
            variant="secondary"
            compact
            disabled={settings.defaultRestSeconds >= REST_MAX}
            onPress={() => stepRest(15)}
            accessibilityLabel="Lengthen default rest by 15 seconds"
          />
        </View>
        <AppText variant="secondary" color={colors.muted}>
          Starts after each working set. Routines can set their own rest per exercise.
        </AppText>
      </Card>

      <SectionHeader title="Body figure" />
      <Card>
        <Segmented
          accessibilityLabel="Body figure used for muscle diagrams"
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
          ]}
          value={settings.bodyFigure}
          onChange={(b) => save({ bodyFigure: b })}
        />
        <AppText variant="secondary" color={colors.muted}>
          Used for the muscle diagrams in exercise guides.
        </AppText>
      </Card>

      <SectionHeader title="Text size" />
      <Card>
        {/* A stepper, not a 5-way picker: the picker's labels wrapped at 200 % (found during T072). */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Button
            title="A−"
            variant="secondary"
            compact
            disabled={scaleIndex <= 0}
            onPress={() => save({ textScale: SCALES[scaleIndex - 1] })}
            accessibilityLabel="Smaller text"
          />
          <AppText variant="headline" tabular style={{ flex: 1, textAlign: 'center' }} accessibilityLabel={`Text size ${settings.textScale} percent`}>
            {settings.textScale}%
          </AppText>
          <Button
            title="A+"
            variant="secondary"
            compact
            disabled={scaleIndex >= SCALES.length - 1}
            onPress={() => save({ textScale: SCALES[scaleIndex + 1] })}
            accessibilityLabel="Larger text"
          />
        </View>
        <AppText variant="secondary" color={colors.muted}>
          Set rows wrap onto two lines above 150{"\u00a0"}%.
        </AppText>
      </Card>

      {/* T073: development builds only; this section is not rendered in release builds. */}
      {__DEV__ ? (
        <>
          <SectionHeader title="Developer" />
          <Card>
            <AppText variant="secondary" color={colors.muted}>
              Development build only. Adds 30 finished sample workouts on the 30 days before today.
            </AppText>
            <Button
              title={seeding ? 'Adding…' : 'Add 30 sample workouts'}
              variant="secondary"
              disabled={seeding}
              onPress={seed}
              accessibilityLabel="Add 30 sample workouts for testing"
            />
            {seedMessage ? <AppText variant="secondary">{seedMessage}</AppText> : null}
          </Card>
        </>
      ) : null}

      <AppText variant="caption" color={colors.faint}>
        Everything is saved on this phone first. An account is optional and only adds backup and sync.
      </AppText>
    </Screen>
  );
}
