// T059 — rest bar: remaining time, Pause/Resume, +30 s, Skip, with a live accessibility label.
import * as Haptics from "expo-haptics";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { formatCountdown } from "../domain/rest";
import { useRestClock } from "../state/restClock";
import { AppText, Button, useTextScale } from "./kit";
import { colors, radius, space } from "./theme";

export function RestBar() {
  const { rest, running, remaining, control } = useRestClock();
  const done = !!rest && remaining === 0;
  const announced = useRef<string | null>(null);
  // FR-032: above 150 % text the controls move under the time so the countdown never wraps.
  const stacked = useTextScale() > 1.5;

  // One haptic when the countdown reaches zero while the screen is open.
  useEffect(() => {
    if (done && rest && announced.current !== rest.setId) {
      announced.current = rest.setId;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
    }
  }, [done, rest]);

  if (!rest) return null;
  const label = done
    ? "Rest done"
    : `Rest ${formatCountdown(remaining)}${running ? "" : ", paused"}`;

  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={label}
      style={{
        flexDirection: stacked ? "column" : "row",
        alignItems: stacked ? "stretch" : "center",
        gap: space.sm,
        padding: space.sm,
        paddingLeft: space.md,
        borderRadius: radius.lg,
        backgroundColor: done ? colors.successSoft : colors.accentSoft,
        borderWidth: 1,
        borderColor: done ? colors.success : colors.accent,
      }}
    >
      <View style={stacked ? undefined : { flex: 1 }}>
        <AppText
          variant="caption"
          color={done ? colors.success : colors.accent}
          weight="700"
        >
          {done ? "REST DONE" : running ? "REST" : "REST · PAUSED"}
        </AppText>
        <AppText variant="title" tabular>
          {formatCountdown(remaining)}
        </AppText>
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: space.sm,
        }}
      >
        {!done ? (
          <Button
            title={running ? "Pause" : "Resume"}
            variant="secondary"
            compact
            onPress={() => control(running ? "pause" : "resume")}
            accessibilityLabel={running ? "Pause rest" : "Resume rest"}
          />
        ) : null}
        <Button
          title="+30 s"
          variant="secondary"
          compact
          onPress={() => control("add30")}
          accessibilityLabel="Add 30 seconds of rest"
        />
        <Button
          title={done ? "Close" : "Skip"}
          variant="ghost"
          compact
          onPress={() => control("skip")}
          accessibilityLabel={done ? "Close rest" : "Skip rest"}
        />
      </View>
    </View>
  );
}
