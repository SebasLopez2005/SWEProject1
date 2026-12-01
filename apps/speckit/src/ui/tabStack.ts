// Shared options for the stack inside each tab: native large titles on iOS 26 (UI-04).
import { colors } from './theme';

export const tabStackOptions = {
  headerLargeTitle: true,
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerStyle: { backgroundColor: colors.canvas },
  // iOS 26: an opaque large-header background draws over the large title (found during T041).
  headerLargeStyle: { backgroundColor: 'transparent' },
  headerTitleStyle: { color: colors.text },
  headerLargeTitleStyle: { color: colors.text },
  headerTintColor: colors.accent,
  contentStyle: { backgroundColor: colors.canvas },
} as const;
