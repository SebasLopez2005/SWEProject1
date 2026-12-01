// T205 — stack for the Library tab (research R24).
import { Stack } from 'expo-router';
import { tabStackOptions } from '../../../ui/tabStack';

export default function LibraryStack() {
  return (
    <Stack screenOptions={tabStackOptions}>
      <Stack.Screen name="index" options={{ title: 'Library' }} />
    </Stack>
  );
}
