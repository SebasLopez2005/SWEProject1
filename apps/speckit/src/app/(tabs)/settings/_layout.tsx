// T025 — stack for the Settings tab so it gets a native large-title header (UI-04).
import { Stack } from 'expo-router';
import { colors } from '../../../ui/theme';

export default function SettingsStack() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitle: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerStyle: { backgroundColor: colors.canvas },
        // iOS 26: an opaque large-header background draws over the large title, so it stays
        // transparent and the canvas shows through (found during T041).
        headerLargeStyle: { backgroundColor: 'transparent' },
        headerTitleStyle: { color: colors.text },
        headerLargeTitleStyle: { color: colors.text },
        headerTintColor: colors.accent,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Settings' }} />
      <Stack.Screen name="account" options={{ title: 'Account', headerLargeTitle: false, headerBackTitle: 'Settings' }} />
    </Stack>
  );
}
