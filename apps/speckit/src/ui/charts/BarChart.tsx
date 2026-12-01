// T303 — bars for weekly volume (research R32). Same touch and accessibility rules as LineChart.
import { useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { colors, MIN_TARGET } from '../theme';
import type { ChartPoint } from './LineChart';
import { compactNumber, niceTicks } from './scale';

const PAD = { left: 40, right: 12, top: 10, bottom: 22 };

export function BarChart({
  bars,
  selected,
  onSelect,
  height = 200,
  dimKeys = [],
}: {
  bars: readonly ChartPoint[];
  selected: string | null;
  onSelect: (key: string) => void;
  height?: number;
  dimKeys?: readonly string[];
}) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const ticks = niceTicks(Math.max(0, ...bars.map((p) => p.value)));
  const top = ticks[ticks.length - 1] || 1;
  const plotW = Math.max(1, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const slot = bars.length ? plotW / bars.length : plotW;
  const barW = Math.max(2, Math.min(28, slot * 0.7));
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const cx = (i: number) => PAD.left + slot * i + slot / 2;

  return (
    <View onLayout={onLayout} style={{ height }}>
      {width > 0 ? (
        <>
          <Svg width={width} height={height} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {ticks.map((t) => (
              <Line key={t} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={colors.separator} strokeWidth={1} />
            ))}
            {ticks.map((t) => (
              <SvgText key={`l${t}`} x={PAD.left - 6} y={y(t) + 4} fill={colors.faint} fontSize={11} textAnchor="end">
                {compactNumber(t)}
              </SvgText>
            ))}
            {bars.map((b, i) => {
              const h = Math.max(b.value > 0 ? 2 : 0, PAD.top + plotH - y(b.value));
              const on = b.key === selected;
              return (
                <Rect
                  key={b.key}
                  x={cx(i) - barW / 2}
                  y={PAD.top + plotH - h}
                  width={barW}
                  height={h}
                  rx={3}
                  fill={on ? colors.text : colors.accent}
                  opacity={dimKeys.includes(b.key) && !on ? 0.5 : 1}
                />
              );
            })}
            {bars.length ? (
              <>
                <SvgText x={PAD.left} y={height - 6} fill={colors.faint} fontSize={11} textAnchor="start">
                  {bars[0].label}
                </SvgText>
                <SvgText x={width - PAD.right} y={height - 6} fill={colors.faint} fontSize={11} textAnchor="end">
                  {bars[bars.length - 1].label}
                </SvgText>
              </>
            ) : null}
          </Svg>
          {bars.map((b, i) => (
            <Pressable
              key={b.key}
              onPress={() => onSelect(b.key)}
              accessibilityRole="button"
              accessibilityLabel={b.a11y}
              accessibilityState={{ selected: b.key === selected }}
              style={{ position: 'absolute', top: 0, bottom: PAD.bottom, left: cx(i) - Math.max(MIN_TARGET, slot) / 2, width: Math.max(MIN_TARGET, slot) }}
            />
          ))}
        </>
      ) : null}
    </View>
  );
}
