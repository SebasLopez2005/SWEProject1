// T223 — the catalog's start and end photos at the pinned revision, alternating every 1.5 s,
// cached by expo-image; offline or missing photos never block the steps (FR-315, FR-316, R28).
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import catalog from '../../assets/catalog/exercises.json';
import { AppText } from './kit';
import { colors, radius, space } from './theme';

const REVISION = (catalog as { revision: string }).revision;
const BASE = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${REVISION}/exercises`;

export function photoUrls(sourceId: string): [string, string] {
  const dir = encodeURIComponent(sourceId);
  return [`${BASE}/${dir}/0.jpg`, `${BASE}/${dir}/1.jpg`];
}

export function FormPhotos({ sourceId, name }: { sourceId: string; name: string }) {
  const urls = photoUrls(sourceId);
  const [frame, setFrame] = useState(0);
  const [failed, setFailed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (reduceMotion || failed) return;
    const t = setInterval(() => setFrame((f) => 1 - f), 1500);
    return () => clearInterval(t);
  }, [reduceMotion, failed]);

  if (failed) {
    return (
      <View style={{ borderRadius: radius.md, backgroundColor: colors.surfaceRaised, padding: space.md }}>
        <AppText variant="secondary" color={colors.muted}>
          Photos need a connection; the steps below work offline.
        </AppText>
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityLabel={`Photos of ${name}: ${frame === 0 ? 'start' : 'end'} position`}
      style={{ borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#fff', aspectRatio: 4 / 3 }}
    >
      {urls.map((u, i) => (
        <Image
          key={u}
          source={{ uri: u }}
          cachePolicy="disk"
          contentFit="contain"
          transition={reduceMotion ? 0 : 250}
          onError={() => setFailed(true)}
          style={{ position: 'absolute', inset: 0, opacity: frame === i ? 1 : 0 }}
        />
      ))}
      <View style={{ position: 'absolute', left: space.sm, bottom: space.sm, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2 }}>
        <AppText variant="caption" color="#fff">
          {frame === 0 ? 'Start' : 'End'}
        </AppText>
      </View>
    </View>
  );
}
