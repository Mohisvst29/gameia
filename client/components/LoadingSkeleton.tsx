import React, { useEffect } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from "react-native-reanimated";

import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface LoadingSkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function LoadingSkeleton({
  width = "100%",
  height = 20,
  borderRadius = BorderRadius.sm,
  style,
}: LoadingSkeletonProps) {
  const { theme } = useTheme();
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withRepeat(withTiming(1, { duration: 1500 }), -1, false);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shimmer.value, [0, 0.5, 1], [0.3, 0.7, 0.3]),
  }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          backgroundColor: theme.backgroundTertiary,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function CardSkeleton() {
  return (
    <View style={styles.cardContainer}>
      <LoadingSkeleton width={50} height={50} borderRadius={25} />
      <View style={styles.cardContent}>
        <LoadingSkeleton width="60%" height={18} />
        <LoadingSkeleton width="40%" height={14} style={{ marginTop: Spacing.sm }} />
      </View>
    </View>
  );
}

export function StatCardSkeleton() {
  return (
    <View style={styles.statContainer}>
      <LoadingSkeleton width={48} height={48} borderRadius={BorderRadius.sm} />
      <View style={styles.statContent}>
        <LoadingSkeleton width="50%" height={14} />
        <LoadingSkeleton width="70%" height={24} style={{ marginTop: Spacing.xs }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {},
  cardContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardContent: {
    flex: 1,
  },
  statContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  statContent: {
    flex: 1,
  },
});
