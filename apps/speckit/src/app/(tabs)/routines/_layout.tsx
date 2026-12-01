// T025 — stack for the Routines tab so it gets a native large-title header (UI-04).
import { Stack } from 'expo-router';
import { colors } from '../../../ui/theme';

export default function RoutinesStack() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitle: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerStyle: { backgroundColor: colors.canvas },
        headerLargeStyle: { backgroundColor: colors.canvas },
        headerTitleStyle: { color: colors.text },
        headerLargeTitleStyle: { color: colors.text },
        headerTintColor: colors.accent,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Routines' }} />
    </Stack>
  );
}
