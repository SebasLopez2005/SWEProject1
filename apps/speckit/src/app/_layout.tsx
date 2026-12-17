// T025 — root stack. Opens the session, applies the text-size setting and gates first launch on
// the unit choice (FR-028).
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { LiveActivityController } from '../state/liveActivity';
import { SessionProvider, useSession } from '../state/session';
import { NotificationsProvider } from '../state/notifications';
import { SyncProvider } from '../state/sync';
import { TextScaleContext } from '../ui/kit';
import { colors } from '../ui/theme';

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }}>
      <ActivityIndicator color={colors.accent} accessibilityLabel="Opening your workouts" />
    </View>
  );
}

function AppStack() {
  const { settings } = useSession();
  return (
    <TextScaleContext.Provider value={settings.textScale / 100}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.canvas },
          headerTintColor: colors.accent,
          headerTitleStyle: { color: colors.text },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.canvas },
          // Keep light status-bar text on every pushed screen (dark theme, UI-01).
          statusBarStyle: 'light',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Protected guard={settings.unit !== null}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="workout/index" options={{ title: 'Workout', headerBackTitle: 'Train' }} />
          <Stack.Screen name="workout/summary/[id]" options={{ title: 'Workout saved' }} />
          <Stack.Screen name="exercise-picker" options={{ title: 'Add exercise', presentation: 'modal' }} />
          <Stack.Screen name="routine/[id]" options={{ title: 'Routine', headerBackTitle: 'Routines' }} />
          <Stack.Screen name="history/[id]" options={{ title: 'Workout', headerBackTitle: 'History' }} />
          <Stack.Screen name="history/edit/[id]" options={{ title: 'Edit workout' }} />
          <Stack.Screen name="exercise/[id]" options={{ title: 'Exercise' }} />
          <Stack.Screen name="exercise/edit" options={{ title: 'Exercise' }} />
          <Stack.Screen name="start/[routineId]" options={{ headerShown: false, animation: 'none' }} />
        </Stack.Protected>
        <Stack.Protected guard={settings.unit === null}>
          <Stack.Screen name="onboarding/unit" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </TextScaleContext.Provider>
  );
}

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <SessionProvider fallback={<Loading />}>
        <SyncProvider>
          <NotificationsProvider>
            <LiveActivityController />
            <AppStack />
          </NotificationsProvider>
        </SyncProvider>
      </SessionProvider>
    </>
  );
}
