// T122 — the save/upload state of one record (FR-216, Constitution II). Never implies an upload
// happened just because there is a connection.
import { recordStatus, type RecordStatus } from '../sync/store';
import type { SyncAggregateType } from '../sync/types';
import { useScoped, useSession } from '../state/session';
import { AppText } from './kit';
import { colors } from './theme';

const LABEL: Record<RecordStatus, { text: string; color: string }> = {
  device: { text: '● Saved on this device', color: colors.success },
  waiting: { text: '● Saved · Waiting to upload', color: colors.accent },
  uploaded: { text: '● Uploaded', color: colors.success },
  needs_sign_in: { text: '● Saved · Needs sign-in', color: colors.accent },
  attention: { text: '● Needs attention', color: colors.danger },
};

export function SyncBadge({ type, id }: { type: SyncAggregateType; id: string }) {
  const { driver, repo } = useSession();
  const { data } = useScoped(['sync', 'activeWorkout', 'finishedWorkouts', 'routines', 'settings'], () => recordStatus(driver, repo.ownerId, type, id), [id, repo]);
  const l = LABEL[data ?? 'device'];
  return (
    <AppText variant="caption" color={l.color} accessibilityLabel={l.text.replace('● ', '')}>
      {l.text}
    </AppText>
  );
}
