// T025, T304 — stack for the Profile tab (named Settings until P4) so it gets a native large-title header (UI-04).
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
      <Stack.Screen name="index" options={{ title: 'Profile' }} />
      <Stack.Screen name="account" options={{ title: 'Account', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="progress" options={{ title: 'Progress', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="muscles" options={{ title: 'Muscle map', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="report" options={{ title: 'Monthly report', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="goals" options={{ title: 'Goals', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="goal-edit" options={{ title: 'Goal', headerLargeTitle: false, headerBackTitle: 'Goals' }} />
      <Stack.Screen name="bodyweight" options={{ title: 'Bodyweight', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="export" options={{ title: 'Export my data', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="schedule" options={{ title: 'Weekly plan', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
      <Stack.Screen name="reminders" options={{ title: 'Reminders', headerLargeTitle: false, headerBackTitle: 'Profile' }} />
    </Stack>
  );
}
