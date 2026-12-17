// The ActivityKit side, through expo-widgets. Returns null wherever Live Activities cannot run
// (Android, web, Expo Go, iOS before 16.2, Live Activities turned off), so callers just skip.
import { Platform } from 'react-native';
import type { WorkoutActivityProps } from '../domain/liveActivity';
import type { ActivityApi, ActivityHandle } from './sync';

type NativeInstance = {
  update(props: WorkoutActivityProps, staleDate?: Date): Promise<void>;
  end(policy?: 'default' | 'immediate', props?: WorkoutActivityProps): Promise<void>;
};

function wrap(i: NativeInstance): ActivityHandle {
  return {
    update: (props, staleDate) => i.update(props, staleDate),
    end: (props) => i.end('immediate', props),
  };
}

export function loadActivityApi(): ActivityApi | null {
  if (Platform.OS !== 'ios') return null;
  const major = parseFloat(String(Platform.Version));
  if (!(major >= 16.2)) return null;
  try {
    // Required lazily so Android, web and tests never load the native module.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { WorkoutActivity } = require('./WorkoutActivity') as typeof import('./WorkoutActivity');
    return {
      existing: () => WorkoutActivity.getInstances().map(wrap),
      start: (props, url, staleDate) => wrap(WorkoutActivity.start(props, url, staleDate)),
    };
  } catch {
    return null;
  }
}
