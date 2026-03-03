import React from "react";
import { StyleSheet, View, I18nManager } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeInDown,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: keyof typeof Feather.glyphMap;
  color?: string;
  subtitle?: string;
  index?: number;
}

export function StatCard({ title, value, icon, color, subtitle, index = 0 }: StatCardProps) {
  const { theme, isDark } = useTheme();
  const iconColor = color || theme.primary;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 80).duration(400).springify().damping(16)}
      style={[
        styles.card,
        {
          backgroundColor: theme.backgroundDefault,
          borderColor: `${iconColor}15`,
          borderWidth: 1,
        },
      ]}
    >
      <View style={[styles.accentBar, { backgroundColor: iconColor }]} />
      <View style={[styles.iconContainer, { backgroundColor: `${iconColor}12` }]}>
        <Feather name={icon} size={22} color={iconColor} />
      </View>
      <View style={styles.content}>
        <ThemedText type="small" style={[styles.title, { color: theme.textSecondary }]}>
          {title}
        </ThemedText>
        <ThemedText type="h3" style={[styles.value, { color: iconColor }]}>
          {value}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="tiny" style={[styles.subtitle, { color: theme.textMuted }]}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
    overflow: "hidden",
  },
  accentBar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    [I18nManager.isRTL ? "right" : "left"]: 0,
    width: 4,
    borderRadius: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    alignItems: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  title: {
    marginBottom: Spacing.xs,
  },
  value: {
    marginBottom: 2,
  },
  subtitle: {},
});
