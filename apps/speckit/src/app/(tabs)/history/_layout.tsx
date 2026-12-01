// T205 — stack for the History tab (research R24).
import { Stack } from 'expo-router';
import { tabStackOptions } from '../../../ui/tabStack';

export default function HistoryStack() {
  return (
    <Stack screenOptions={tabStackOptions}>
      <Stack.Screen name="index" options={{ title: 'History' }} />
    </Stack>
  );
}
