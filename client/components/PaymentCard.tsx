import React from "react";
import { StyleSheet, View, Pressable, I18nManager, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  FadeInDown,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface PaymentCardProps {
  memberName: string;
  memberImage?: string | null;
  monthNumber: number;
  paid: boolean;
  paidAt: string | null;
  amount: number;
  onToggle?: () => void;
  isAdmin?: boolean;
  index?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PaymentCard({
  memberName,
  memberImage,
  monthNumber,
  paid,
  paidAt,
  amount,
  onToggle,
  isAdmin = false,
  index = 0,
}: PaymentCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (isAdmin) {
      scale.value = withSpring(0.97, { damping: 15, stiffness: 150 });
    }
  };

  const handlePressOut = () => {
    if (isAdmin) {
      scale.value = withSpring(1, { damping: 15, stiffness: 150 });
    }
  };

  const handlePress = () => {
    if (isAdmin && onToggle) {
      Haptics.impactAsync(paid ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
      onToggle();
    }
  };

  const statusColor = paid ? theme.success : theme.error;
  const statusIcon = paid ? "check-circle" : "x-circle";
  const statusText = paid ? "مدفوع" : "غير مدفوع";

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" });
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 50).duration(350).springify().damping(16)}
    >
      <AnimatedPressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={!isAdmin}
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundDefault,
            borderColor: `${statusColor}20`,
          },
          animatedStyle,
        ]}
      >
        <View style={[styles.statusStrip, { backgroundColor: statusColor }]} />

        {memberImage ? (
          <View style={styles.memberImageContainer}>
            <Image source={{ uri: memberImage }} style={styles.memberImage} />
            <View style={[styles.memberImageStatusDot, { backgroundColor: statusColor }]}>
              <Feather name={statusIcon} size={10} color="#fff" />
            </View>
          </View>
        ) : (
          <View style={[styles.statusIconContainer, { backgroundColor: `${statusColor}12` }]}>
            <Feather name={statusIcon} size={20} color={statusColor} />
          </View>
        )}

        <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText type="h4" style={styles.name}>
              {memberName}
            </ThemedText>
            <ThemedText type="body" style={{ color: theme.primary, fontWeight: "700" }}>
              {amount.toLocaleString("ar-SA")} ر.س
            </ThemedText>
          </View>

          <View style={styles.footer}>
            <View style={[styles.statusBadge, { backgroundColor: `${statusColor}10` }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <ThemedText type="small" style={{ color: statusColor }}>
                {statusText}
              </ThemedText>
            </View>
            <ThemedText type="tiny" style={{ color: theme.textMuted }}>
              الشهر {monthNumber}
            </ThemedText>
          </View>

          {paidAt ? (
            <ThemedText type="tiny" style={{ color: theme.textMuted, marginTop: Spacing.xs }}>
              تم الدفع في {formatDate(paidAt)}
            </ThemedText>
          ) : null}
        </View>

        {isAdmin ? (
          <View style={[styles.toggleHint, { backgroundColor: `${theme.primary}08` }]}>
            <Feather name="refresh-cw" size={16} color={theme.primary} />
          </View>
        ) : null}
      </AnimatedPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  statusStrip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    [I18nManager.isRTL ? "right" : "left"]: 0,
    width: 4,
  },
  statusIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    marginEnd: Spacing.md,
  },
  memberImageContainer: {
    width: 42,
    height: 42,
    marginEnd: Spacing.md,
    position: "relative",
  },
  memberImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  memberImageStatusDot: {
    position: "absolute",
    bottom: -2,
    [I18nManager.isRTL ? "left" : "right"]: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  name: {
    flex: 1,
  },
  footer: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  toggleHint: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginStart: Spacing.md,
  },
});
