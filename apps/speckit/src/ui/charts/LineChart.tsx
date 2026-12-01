// T303 — a small accessible line chart (research R32). Each point has a 44 pt touch target, and
// the selection is described in text by the caller.
import { useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { colors, MIN_TARGET } from '../theme';
import { compactNumber, niceTicks } from './scale';

export type ChartPoint = { key: string; value: number; label: string; a11y: string };

const PAD = { left: 40, right: 12, top: 10, bottom: 22 };

export function LineChart({
  points,
  selected,
  onSelect,
  height = 200,
  axisLabel,
}: {
  points: readonly ChartPoint[];
  selected: string | null;
  onSelect: (key: string) => void;
  height?: number;
  axisLabel: string;
}) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const ticks = niceTicks(Math.max(0, ...points.map((p) => p.value)));
  const top = ticks[ticks.length - 1] || 1;
  const plotW = Math.max(1, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length <= 1 ? plotW / 2 : (i * plotW) / (points.length - 1));
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const step = points.length <= 1 ? plotW : plotW / (points.length - 1);
  const target = Math.max(MIN_TARGET, step);
  const firstLabel = points[0]?.label;
  const lastLabel = points[points.length - 1]?.label;

  return (
    <View onLayout={onLayout} style={{ height }} accessible={false}>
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
            {points.length > 1 ? (
              <Polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} fill="none" stroke={colors.accent} strokeWidth={2.5} />
            ) : null}
            {points.map((p, i) => (
              <Circle key={p.key} cx={x(i)} cy={y(p.value)} r={p.key === selected ? 6 : 3.5} fill={p.key === selected ? colors.text : colors.accent} />
            ))}
            {firstLabel ? (
              <SvgText x={PAD.left} y={height - 6} fill={colors.faint} fontSize={11} textAnchor="start">
                {firstLabel}
              </SvgText>
            ) : null}
            {lastLabel && points.length > 1 ? (
              <SvgText x={width - PAD.right} y={height - 6} fill={colors.faint} fontSize={11} textAnchor="end">
                {lastLabel}
              </SvgText>
            ) : null}
          </Svg>
          {points.map((p, i) => (
            <Pressable
              key={p.key}
              onPress={() => onSelect(p.key)}
              accessibilityRole="button"
              accessibilityLabel={p.a11y}
              accessibilityHint={`Shows this ${axisLabel.toLowerCase()} value`}
              accessibilityState={{ selected: p.key === selected }}
              style={{ position: 'absolute', top: 0, bottom: PAD.bottom, left: x(i) - target / 2, width: target }}
            />
          ))}
        </>
      ) : null}
    </View>
  );
}
