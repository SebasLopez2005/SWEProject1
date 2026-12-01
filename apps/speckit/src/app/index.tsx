// Entry route: first launch goes to the unit choice (FR-028), otherwise to the Train tab.
import { Redirect } from 'expo-router';
import { useSession } from '../state/session';

export default function Index() {
  const { settings } = useSession();
  return <Redirect href={settings.unit ? '/train' : '/onboarding/unit'} />;
}
