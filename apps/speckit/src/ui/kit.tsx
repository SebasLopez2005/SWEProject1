// T023 — UI kit. Text scaled by the text-size setting, Liquid Glass primary actions with a solid
// fallback when unavailable or Reduce Transparency is on (UI-02), 44 pt targets and
// accessibility labels on every control (FR-032).
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { colors, MIN_TARGET, radius, space, typeScale, type TypeVariant } from './theme';

export const TextScaleContext = createContext(1);

export function useTextScale(): number {
  return useContext(TextScaleContext);
}

export function AppText({
  children,
  variant = 'body',
  color = colors.text,
  weight,
  tabular,
  style,
  numberOfLines,
  accessibilityLabel,
}: {
  children: ReactNode;
  variant?: TypeVariant;
  color?: string;
  weight?: TextStyle['fontWeight'];
  tabular?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  accessibilityLabel?: string;
}) {
  const scale = useTextScale();
  const t = typeScale[variant];
  return (
    <Text
      // The in-app setting replaces Dynamic Type so the multiplier is exact (research R10).
      allowFontScaling={false}
      numberOfLines={numberOfLines}
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          color,
          fontSize: t.size * scale,
          lineHeight: t.line * scale,
          fontWeight: weight ?? t.weight,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

function useReduceTransparency(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then(setReduce)
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

const glassAvailable = Platform.OS === 'ios' && isLiquidGlassAvailable();

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  accessibilityLabel,
  accessibilityHint,
  style,
  compact,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const reduceTransparency = useReduceTransparency();
  const fg =
    variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.danger : variant === 'ghost' ? colors.accent : colors.text;
  const bg =
    variant === 'primary' ? colors.accent : variant === 'danger' ? colors.dangerSoft : variant === 'ghost' ? 'transparent' : colors.surfaceRaised;
  const shape: ViewStyle = {
    minHeight: compact ? 36 : MIN_TARGET,
    paddingHorizontal: compact ? space.md : space.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.45 : 1,
  };
  const label = (
    <AppText variant={compact ? 'secondary' : 'body'} weight="600" color={fg}>
      {title}
    </AppText>
  );
  const useGlass = glassAvailable && !reduceTransparency && !disabled && (variant === 'primary' || variant === 'secondary');
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={compact ? 4 : 0}
      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }, style]}
    >
      {useGlass ? (
        <GlassView
          isInteractive
          glassEffectStyle="regular"
          tintColor={variant === 'primary' ? colors.accent : undefined}
          style={[shape, { overflow: 'hidden' }]}
        >
          {label}
        </GlassView>
      ) : (
        <View style={[shape, { backgroundColor: bg }]}>{label}</View>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, gap: space.sm }, style]}>
      {children}
    </View>
  );
}

export function SectionHeader({ title }: { title: string }) {
  return (
    <AppText variant="caption" color={colors.muted} style={{ marginTop: space.sm, marginLeft: space.xs, letterSpacing: 0.6 }}>
      {title.toUpperCase()}
    </AppText>
  );
}

export function ListRow({
  title,
  subtitle,
  value,
  onPress,
  accessibilityLabel,
  destructive,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  destructive?: boolean;
}) {
  // FR-032: above 150 % text the value moves under the title and the subtitle is not cut short.
  const wide = useTextScale() > 1.5;
  const valueText = value ? (
    <AppText variant="secondary" color={colors.muted} tabular>
      {value}
    </AppText>
  ) : null;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ')}
      style={({ pressed }) => ({
        minHeight: MIN_TARGET,
        paddingVertical: space.sm,
        paddingHorizontal: space.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        backgroundColor: pressed ? colors.surfacePressed : 'transparent',
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <AppText color={destructive ? colors.danger : colors.text}>{title}</AppText>
        {subtitle ? (
          <AppText variant="secondary" color={colors.muted} numberOfLines={wide ? undefined : 2}>
            {subtitle}
          </AppText>
        ) : null}
        {wide ? valueText : null}
      </View>
      {wide ? null : valueText}
      {onPress ? (
        <AppText color={colors.faint} variant="headline">
          ›
        </AppText>
      ) : null}
    </Pressable>
  );
}

/** Rows inside one rounded group with hairline separators (UI-04). */
export function Group({ children }: { children: ReactNode }) {
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' }}>
      {items.map((child, i) => (
        <View key={i}>
          {/* Hairline separator inset from the left edge; the row content itself is not shifted. */}
          {i > 0 ? <View style={{ height: 0.5, backgroundColor: colors.separator, marginLeft: space.md }} /> : null}
          {child}
        </View>
      ))}
    </View>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
  accessibilityLabel: string;
}) {
  const stacked = useTextScale() > 1.5;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      // FR-032: options stack above 150 % text so their labels never wrap mid-word.
      style={{ flexDirection: stacked ? 'column' : 'row', backgroundColor: colors.surfaceRaised, borderRadius: radius.md, padding: 3, gap: 3 }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ selected }}
            // T075: the 38 pt segment plus 3 pt above and below reaches the 44 pt target.
            hitSlop={{ top: 3, bottom: 3 }}
            style={{
              flex: stacked ? undefined : 1,
              minHeight: stacked ? MIN_TARGET : 38,
              borderRadius: radius.sm,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? colors.surfacePressed : 'transparent',
            }}
          >
            <AppText variant="secondary" weight={selected ? '700' : '500'} color={selected ? colors.text : colors.muted}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function NumberField({
  value,
  onChangeText,
  accessibilityLabel,
  placeholder,
  invalid,
  decimal,
  width = 64,
  style,
  ...rest
}: {
  value: string;
  onChangeText: (t: string) => void;
  accessibilityLabel: string;
  placeholder?: string;
  invalid?: boolean;
  decimal?: boolean;
  width?: number;
  style?: StyleProp<TextStyle>;
} & Pick<TextInputProps, 'onSubmitEditing' | 'returnKeyType' | 'editable' | 'selectTextOnFocus'>) {
  const scale = useTextScale();
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      accessibilityLabel={accessibilityLabel}
      placeholder={placeholder}
      placeholderTextColor={colors.faint}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      keyboardAppearance="dark"
      allowFontScaling={false}
      selectTextOnFocus
      style={[
        {
          minWidth: width * Math.min(scale, 1.5),
          // T075: 44 pt touch target (FR-032, Constitution V).
          minHeight: MIN_TARGET,
          paddingHorizontal: space.sm,
          borderRadius: radius.sm,
          backgroundColor: colors.surfaceRaised,
          borderWidth: 1,
          borderColor: invalid ? colors.danger : 'transparent',
          color: colors.text,
          fontSize: typeScale.body.size * scale,
          fontVariant: ['tabular-nums'],
          textAlign: 'center',
        },
        style,
      ]}
      {...rest}
    />
  );
}

/** Scrollable screen body under a native large-title header. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.lg, paddingBottom: 120, gap: space.md }}
    >
      {children}
    </ScrollView>
  );
}

export function Banner({ tone = 'info', children }: { tone?: 'info' | 'danger' | 'success'; children: ReactNode }) {
  const bg = tone === 'danger' ? colors.dangerSoft : tone === 'success' ? colors.successSoft : colors.accentSoft;
  const fg = tone === 'danger' ? colors.danger : tone === 'success' ? colors.success : colors.accent;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: bg, borderRadius: radius.md, padding: space.md }}>
      <AppText variant="secondary" color={fg}>
        {children}
      </AppText>
    </View>
  );
}

/** Confirmation with a named destructive action (FR-008, FR-015). */
export function confirm(title: string, message: string, action: string, onConfirm: () => void, destructive = true) {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}
