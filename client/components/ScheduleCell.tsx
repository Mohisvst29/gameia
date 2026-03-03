import React from "react";
import { StyleSheet, View, Pressable, I18nManager } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInRight, FadeInLeft } from "react-native-reanimated";

const FadeInHorizontal = I18nManager.isRTL ? FadeInLeft : FadeInRight;

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

type CellStatus = "paid" | "current" | "upcoming" | "unpaid";

interface ScheduleCellProps {
  monthNumber: number;
  memberName: string;
  status: CellStatus;
  amount: number;
  onPress?: () => void;
  dateLabel?: string;
  index?: number;
}

export function ScheduleCell({
  monthNumber,
  memberName,
  status,
  amount,
  onPress,
  dateLabel,
  index = 0,
}: ScheduleCellProps) {
  const { theme, isDark } = useTheme();

  const getStatusStyles = () => {
    switch (status) {
      case "paid":
        return {
          gradientColors: isDark ? ["#065F46", "#064E3B"] : ["#ECFDF5", "#D1FAE5"],
          borderColor: `${theme.success}40`,
          textColor: theme.success,
          icon: "check-circle" as const,
          badgeBg: `${theme.success}20`,
        };
      case "current":
        return {
          gradientColors: isDark ? ["#78350F", "#713F12"] : ["#FFFBEB", "#FEF3C7"],
          borderColor: `${theme.warning}40`,
          textColor: theme.warning,
          icon: "clock" as const,
          badgeBg: `${theme.warning}20`,
        };
      case "unpaid":
        return {
          gradientColors: isDark ? ["#7F1D1D", "#991B1B"] : ["#FEF2F2", "#FEE2E2"],
          borderColor: `${theme.error}40`,
          textColor: theme.error,
          icon: "alert-circle" as const,
          badgeBg: `${theme.error}20`,
        };
      default:
        return {
          gradientColors: isDark ? [theme.backgroundSecondary, theme.backgroundSecondary] : [theme.backgroundSecondary, "#F1F5F9"],
          borderColor: theme.border,
          textColor: theme.textMuted,
          icon: "circle" as const,
          badgeBg: `${theme.textMuted}10`,
        };
    }
  };

  const s = getStatusStyles();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  return (
    <Animated.View entering={FadeInHorizontal.delay(index * 100).duration(400).springify()}>
      <Pressable
        onPress={onPress ? handlePress : undefined}
        style={({ pressed }) => [
          styles.cell,
          { borderColor: s.borderColor, transform: [{ scale: pressed ? 0.96 : 1 }] },
        ]}
      >
        <LinearGradient
          colors={s.gradientColors as [string, string]}
          style={styles.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.header}>
            <ThemedText type="small" style={{ color: s.textColor, fontWeight: "700" }}>
              {dateLabel || `الشهر ${monthNumber}`}
            </ThemedText>
            <View style={[styles.statusBadge, { backgroundColor: s.badgeBg }]}>
              <Feather name={s.icon} size={14} color={s.textColor} />
            </View>
          </View>
          <ThemedText type="body" style={[styles.memberName, { color: theme.text }]} numberOfLines={1}>
            {memberName}
          </ThemedText>
          <ThemedText type="tiny" style={{ color: theme.textSecondary }}>
            {amount.toLocaleString("ar-SA")} ر.س
          </ThemedText>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    minWidth: 140,
    marginEnd: Spacing.md,
    marginBottom: Spacing.sm,
    overflow: "hidden",
  },
  gradient: {
    padding: Spacing.lg,
  },
  header: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  statusBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  memberName: {
    marginBottom: Spacing.xs,
    fontWeight: "600",
  },
});
