// T303 — the accessible table behind every chart (FR-405). Collapsed under "Show numbers".
import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Button } from '../kit';
import { colors, space } from '../theme';

export function DataTable({ title, columns, rows }: { title: string; columns: [string, string]; rows: readonly [string, string][] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: space.sm }}>
      <Button
        title={open ? 'Hide numbers' : 'Show numbers'}
        variant="secondary"
        compact
        onPress={() => setOpen(!open)}
        accessibilityLabel={`${open ? 'Hide' : 'Show'} the numbers for ${title}`}
      />
      {open ? (
        <View accessibilityLabel={`${title} table`} style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
              {columns[0].toUpperCase()}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {columns[1].toUpperCase()}
            </AppText>
          </View>
          {rows.map(([a, b], i) => (
            <View
              key={`${a}-${i}`}
              accessible
              accessibilityLabel={`${a}: ${b}`}
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.separator }}
            >
              <AppText variant="secondary" style={{ flex: 1, minWidth: 120 }}>
                {a}
              </AppText>
              <AppText variant="secondary" tabular>
                {b}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
