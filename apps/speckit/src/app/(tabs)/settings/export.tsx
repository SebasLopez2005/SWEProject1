// T414 — Export my data (FR-506–FR-508, TR-10, research R40). Files are written to the app's
// cache and leave the phone only through the share sheet the lifter opens.
import { Directory, File, Paths } from 'expo-file-system';
import { useState } from 'react';
import { Share, Switch, View } from 'react-native';
import { addDays, formatDayDate, todayLocal } from '../../../domain/dates';
import type { ExportFile } from '../../../data/exportData';
import { useSession } from '../../../state/session';
import { Chips } from '../../../ui/Chips';
import { AppText, Banner, Button, Card, Screen, SectionHeader } from '../../../ui/kit';
import { colors, MIN_TARGET, space } from '../../../ui/theme';

type Period = 'Last 30 days' | 'Custom' | 'All time';
const PERIODS: readonly Period[] = ['Last 30 days', 'Custom', 'All time'];

export default function ExportScreen() {
  const { repo, settings } = useSession();
  const today = todayLocal();
  const [period, setPeriod] = useState<Period>('Last 30 days');
  const [from, setFrom] = useState(addDays(today, -89));
  const [to, setTo] = useState(today);
  const [sets, setSets] = useState(true);
  const [reports, setReports] = useState(true);
  const [bodyweight, setBodyweight] = useState(false);
  const [files, setFiles] = useState<(ExportFile & { uri: string })[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const range = period === 'Last 30 days' ? { from: addDays(today, -29), to: today } : period === 'All time' ? { from: null, to: today } : { from, to };

  const build = async () => {
    try {
      setError(null);
      setMessage(null);
      if (!sets && !reports && !bodyweight) throw new Error('Choose at least one file.');
      const out = await repo.buildExport({ ...range, sets, reports, bodyweight }, settings.unit ?? 'kg', today);
      const dir = new Directory(Paths.cache, `export-${today}`);
      if (!dir.exists) dir.create({ intermediates: true });
      const written = out.map((f) => {
        const file = new File(dir, f.name);
        file.create({ overwrite: true });
        file.write(f.content);
        return { ...f, uri: file.uri };
      });
      setFiles(written);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed.');
    }
  };

  const share = async (f: { name: string; uri: string }) => {
    const r = await Share.share({ url: f.uri, title: f.name });
    setMessage(r.action === Share.dismissedAction ? `${f.name} was not shared.` : `${f.name} handed to the app you chose.`);
  };

  const toggle = (label: string, value: boolean, set: (v: boolean) => void, note?: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: MIN_TARGET }}>
      <View style={{ flex: 1 }}>
        <AppText>{label}</AppText>
        {note ? (
          <AppText variant="caption" color={colors.muted}>
            {note}
          </AppText>
        ) : null}
      </View>
      <Switch value={value} onValueChange={(v) => (set(v), setFiles(null))} trackColor={{ true: colors.accent, false: colors.surfacePressed }} accessibilityLabel={label} />
    </View>
  );

  const stepper = (label: string, value: string, set: (d: string) => void, max: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <AppText style={{ width: 48 }}>{label}</AppText>
      <Button title="−7" variant="secondary" compact onPress={() => (set(addDays(value, -7)), setFiles(null))} accessibilityLabel={`${label} one week earlier`} />
      <AppText weight="600" style={{ flex: 1, textAlign: 'center' }}>
        {formatDayDate(value)}
      </AppText>
      <Button title="+7" variant="secondary" compact disabled={addDays(value, 7) > max} onPress={() => (set(addDays(value, 7)), setFiles(null))} accessibilityLabel={`${label} one week later`} />
    </View>
  );

  return (
    <Screen>
      <AppText variant="secondary" color={colors.muted}>
        CSV files you can open in a spreadsheet or send to any app. Works offline. Nothing is sent until you pick where it goes.
      </AppText>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <SectionHeader title="Period" />
      <Chips options={PERIODS} value={period} onChange={(p) => p && (setPeriod(p), setFiles(null))} label="Period" format={(p) => p} />
      {period === 'Custom' ? (
        <Card>
          {stepper('From', from, setFrom, to)}
          {stepper('To', to, setTo, today)}
        </Card>
      ) : null}
      <SectionHeader title="Files" />
      <Card>
        {toggle('Workout sets', sets, setSets, 'One row per set: targets and what you did, in the units you entered')}
        {toggle('Monthly reports', reports, setReports)}
        {toggle('Bodyweight', bodyweight, setBodyweight, 'Off unless you turn it on')}
      </Card>
      <Button title="Create files" onPress={() => void build()} />
      {files ? (
        <Card>
          {files.map((f) => (
            <View key={f.name} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
              <AppText style={{ flex: 1 }}>
                {f.name} · {f.rows} {f.rows === 1 ? 'row' : 'rows'}
              </AppText>
              <Button title="Share" variant="secondary" compact onPress={() => void share(f)} accessibilityLabel={`Share ${f.name}`} />
            </View>
          ))}
        </Card>
      ) : null}
      {message ? <AppText variant="secondary">{message}</AppText> : null}
    </Screen>
  );
}
