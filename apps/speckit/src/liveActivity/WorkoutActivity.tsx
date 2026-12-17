// iOS Live Activity layout for the active workout (Lock Screen banner + Dynamic Island), built
// with expo-widgets. The 'widget' function below is serialized at build time and evaluated inside
// the widget extension, so it must be self-contained: no hooks, no outer variables (colours are
// repeated here from src/ui/theme.ts), only @expo/ui SwiftUI components and modifiers.
// Timers use SwiftUI's own timer text, so elapsed time and the rest countdown tick without updates.
import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { activityBackgroundTint, font, foregroundStyle, frame, lineLimit, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';
import type { WorkoutActivityProps } from '../domain/liveActivity';

const WorkoutActivityLayout = (props: WorkoutActivityProps, environment: LiveActivityEnvironment) => {
  'widget';
  const canvas = '#101012';
  const ink = '#F4F1EA';
  const muted = '#A6A198';
  const gold = '#E2C48E';
  const DAY = 24 * 60 * 60 * 1000;

  const now = Date.now();
  const resting = props.restEndsAt != null && props.restEndsAt > now && !environment.isStale;
  const paused = props.restPausedMs != null;
  const restDone = props.restEndsAt != null && !resting;
  const pausedText = paused
    ? Math.floor(Math.ceil((props.restPausedMs || 0) / 1000) / 60) + ':' + String(Math.ceil((props.restPausedMs || 0) / 1000) % 60).padStart(2, '0')
    : '';
  const detail = [props.setLabel, props.target].filter((s) => !!s).join(' · ');

  const elapsed = (size: number, color: string, width: number) =>
    props.startedAt != null ? (
      <Text
        timerInterval={{ lower: new Date(props.startedAt), upper: new Date(props.startedAt + DAY) }}
        countsDown={false}
        modifiers={[font({ size, weight: 'semibold' }), monospacedDigit(), foregroundStyle(color), frame({ width, alignment: 'trailing' })]}
      />
    ) : (
      <Image systemName="dumbbell.fill" size={size} color={color} />
    );

  const restTimer = (size: number, width: number) =>
    resting ? (
      <Text
        timerInterval={{ lower: new Date(now), upper: new Date(props.restEndsAt as number) }}
        countsDown
        modifiers={[font({ size, weight: 'bold' }), monospacedDigit(), foregroundStyle(gold), frame({ width, alignment: 'trailing' })]}
      />
    ) : paused ? (
      <Text modifiers={[font({ size, weight: 'bold' }), monospacedDigit(), foregroundStyle(muted), frame({ width, alignment: 'trailing' })]}>{pausedText}</Text>
    ) : null;

  const restLine = () =>
    resting || paused ? (
      <HStack spacing={6}>
        <Image systemName={paused ? 'pause.fill' : 'timer'} size={13} color={paused ? muted : gold} />
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(paused ? muted : gold)]}>{paused ? 'Rest paused' : 'Rest'}</Text>
        <Spacer />
        {restTimer(28, 96)}
      </HStack>
    ) : restDone ? (
      <HStack spacing={6}>
        <Image systemName="checkmark.circle.fill" size={13} color={gold} />
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(gold)]}>Rest done</Text>
        <Spacer />
        <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>Next set</Text>
      </HStack>
    ) : null;

  const exerciseBlock = () => (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(ink), lineLimit(1)]}>{props.exercise || 'Add your first exercise'}</Text>
      {detail ? <Text modifiers={[font({ size: 13 }), monospacedDigit(), foregroundStyle(muted), lineLimit(1)]}>{detail}</Text> : null}
    </VStack>
  );

  return {
    banner: (
      <VStack alignment="leading" spacing={10} modifiers={[padding({ all: 16 }), activityBackgroundTint(canvas)]}>
        <HStack spacing={8}>
          <Image systemName="dumbbell.fill" size={14} color={gold} />
          <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(ink), lineLimit(1)]}>{props.title}</Text>
          <Spacer />
          {props.startedAt != null ? elapsed(14, muted, 72) : null}
        </HStack>
        {exerciseBlock()}
        {restLine()}
      </VStack>
    ),
    compactLeading: <Image systemName={resting ? 'timer' : 'dumbbell.fill'} size={14} color={gold} />,
    compactTrailing: resting || paused ? restTimer(14, 44) : restDone ? <Image systemName="checkmark" size={14} color={gold} /> : elapsed(14, ink, 56),
    minimal: resting ? restTimer(12, 36) : <Image systemName={restDone ? 'checkmark' : 'dumbbell.fill'} size={12} color={gold} />,
    expandedLeading: (
      <HStack spacing={6} modifiers={[padding({ leading: 4 })]}>
        <Image systemName="dumbbell.fill" size={14} color={gold} />
        <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(ink), lineLimit(1)]}>{props.title}</Text>
      </HStack>
    ),
    expandedTrailing: elapsed(14, muted, 72),
    expandedBottom: (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ horizontal: 4, top: 4 })]}>
        {exerciseBlock()}
        {restLine()}
      </VStack>
    ),
  };
};

export const WorkoutActivity = createLiveActivity<WorkoutActivityProps>('WorkoutActivity', WorkoutActivityLayout);
