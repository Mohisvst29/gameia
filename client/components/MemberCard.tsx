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
import { Member, formatMonthDate } from "@/contexts/Jam3eyaContext";

const GOLD = "#D4A017";

interface MemberCardProps {
  member: Member;
  payoutMonth: number;
  monthlyAmount?: number;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isAdmin?: boolean;
  startDate?: string;
  totalMonths?: number;
  memberIndex?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function getSharesLabel(shares: number): string {
  if (shares === 0.5) return "نصف فرد";
  if (shares === 1) return "فرد كامل";
  if (shares === 1.5) return "فرد ونصف";
  if (shares === 2) return "فردين";
  if (shares === 2.5) return "فردين ونصف";
  if (shares === 3) return "ثلاثة أفراد";
  return `${shares} فرد`;
}

export function MemberCard({
  member,
  payoutMonth,
  monthlyAmount,
  onPress,
  onEdit,
  onDelete,
  isAdmin = false,
  startDate,
  totalMonths,
  memberIndex,
}: MemberCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const getInitials = (name: string) => {
    return name.charAt(0);
  };

  const statusColor = member.status === "active" ? theme.success : theme.textMuted;
  const shares = member.shares || 1;
  const sharesLabel = getSharesLabel(shares);
  const isHalfShare = shares < 1;
  const isMultiShare = shares > 1;

  const sharesColor = isHalfShare ? theme.info : isMultiShare ? GOLD : theme.primary;

  const payoutOrdersList = member.payoutOrders && member.payoutOrders.length > 0
    ? member.payoutOrders
    : [payoutMonth];

  return (
    <Animated.View
      entering={FadeInDown.delay((memberIndex || 0) * 60).duration(400).springify().damping(16)}
    >
      <AnimatedPressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundDefault,
            borderColor: `${sharesColor}20`,
          },
          animatedStyle,
        ]}
      >
        <View style={styles.leftSection}>
          {member.profileImage ? (
            <View style={[styles.avatar, { borderColor: `${sharesColor}30`, overflow: "hidden" }]}>
              <Image source={{ uri: member.profileImage }} style={styles.avatarImage} />
            </View>
          ) : (
            <View style={[styles.avatar, { backgroundColor: `${sharesColor}15`, borderColor: `${sharesColor}30` }]}>
              <ThemedText type="h3" style={{ color: sharesColor }}>
                {getInitials(member.name)}
              </ThemedText>
            </View>
          )}
          {memberIndex != null ? (
            <View style={[styles.indexBadge, { backgroundColor: `${theme.textMuted}15` }]}>
              <ThemedText type="tiny" style={{ color: theme.textSecondary, fontWeight: "700" }}>
                #{memberIndex}
              </ThemedText>
            </View>
          ) : null}
        </View>

        <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText type="h4" style={styles.name}>
              {member.name}
            </ThemedText>
            <View style={styles.badges}>
              {shares !== 1 ? (
                <View style={[styles.sharesBadge, { backgroundColor: `${sharesColor}15`, borderColor: `${sharesColor}30` }]}>
                  <ThemedText type="tiny" style={{ color: sharesColor, fontWeight: "700" }}>
                    {sharesLabel}
                  </ThemedText>
                </View>
              ) : null}
              <View style={[styles.statusBadge, { backgroundColor: `${statusColor}15` }]}>
                <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                <ThemedText type="tiny" style={{ color: statusColor }}>
                  {member.status === "active" ? "نشط" : "غير نشط"}
                </ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.details}>
            <View style={styles.detailRow}>
              <Feather name="phone" size={13} color={theme.textMuted} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginHorizontal: Spacing.xs }}>
                {member.phone}
              </ThemedText>
            </View>
          </View>

          <View style={styles.payoutDatesContainer}>
            {payoutOrdersList.map((order, index) => (
              <View key={`${order}-${index}`} style={[styles.payoutDateRow, { backgroundColor: `${GOLD}08`, borderColor: `${GOLD}20` }]}>
                <Feather name="calendar" size={12} color={GOLD} />
                <ThemedText type="tiny" style={{ color: GOLD, marginStart: 4, fontWeight: "600" }}>
                  {payoutOrdersList.length > 1 ? `الفرد ${index + 1}: ` : "دور الاستلام: "}
                  الشهر {order}
                  {totalMonths ? ` من ${totalMonths}` : ""}
                  {startDate ? ` (${formatMonthDate(startDate, order)})` : ""}
                </ThemedText>
              </View>
            ))}
          </View>

          {monthlyAmount != null && monthlyAmount > 0 ? (
            <View style={[styles.amountRow, { backgroundColor: `${sharesColor}08` }]}>
              <Feather name="credit-card" size={12} color={sharesColor} />
              <ThemedText type="tiny" style={{ color: sharesColor, marginStart: Spacing.xs, fontWeight: "600" }}>
                القسط الشهري: {monthlyAmount.toLocaleString("ar-SA")} ر.س
              </ThemedText>
            </View>
          ) : null}
        </View>

        {isAdmin ? (
          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onEdit?.();
              }}
              style={({ pressed }) => [
                styles.actionButton,
                { backgroundColor: `${theme.info}10`, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Feather name="edit-2" size={15} color={theme.info} />
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onDelete?.();
              }}
              style={({ pressed }) => [
                styles.actionButton,
                { backgroundColor: `${theme.error}10`, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Feather name="trash-2" size={15} color={theme.error} />
            </Pressable>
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
    gap: Spacing.md,
    borderWidth: 1,
  },
  leftSection: {
    alignItems: "center",
    gap: 4,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  indexBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
    flexWrap: "wrap",
  },
  name: {
    flex: 1,
  },
  badges: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    gap: Spacing.xs,
    flexWrap: "wrap",
  },
  sharesBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  statusBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  details: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    gap: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  detailRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
  },
  payoutDatesContainer: {
    gap: 4,
    marginBottom: Spacing.xs,
  },
  payoutDateRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    alignSelf: I18nManager.isRTL ? "flex-end" : "flex-start",
    borderWidth: 1,
  },
  amountRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    alignSelf: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  actions: {
    flexDirection: "column",
    gap: Spacing.sm,
  },
  actionButton: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
