import React, { useState, useMemo } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  RefreshControl,
  Pressable,
  I18nManager,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { PaymentCard } from "@/components/PaymentCard";
import { EmptyState } from "@/components/EmptyState";
import { CardSkeleton } from "@/components/LoadingSkeleton";
import { useTheme } from "@/hooks/useTheme";
import { useJam3eya, Payment, Member } from "@/contexts/Jam3eyaContext";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

interface PaymentWithMember extends Payment {
  member: Member;
}

export default function PaymentsScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    jam3eya,
    members,
    payments,
    isLoading,
    togglePayment,
    getCurrentMonth,
    refreshData,
  } = useJam3eya();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const isAdmin = user?.role === "admin";
  const currentMonth = getCurrentMonth();

  const activeMonth = selectedMonth ?? currentMonth;

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  const monthPayments = useMemo(() => {
    return payments
      .filter((p) => p.monthNumber === activeMonth)
      .map((p) => ({
        ...p,
        member: members.find((m) => m.id === p.memberId)!,
      }))
      .filter((p) => p.member)
      .sort((a, b) => a.member.payoutOrder - b.member.payoutOrder);
  }, [payments, members, activeMonth]);

  const handleToggle = async (payment: PaymentWithMember) => {
    await togglePayment(payment.memberId, payment.monthNumber);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  if (!jam3eya) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <EmptyState
          image={require("../../assets/images/empty-jam3eya.png")}
          title="لا توجد جمعية"
          description="قم بإنشاء جمعية أولاً"
        />
      </View>
    );
  }

  const renderMonthSelector = () => (
    <Animated.View entering={FadeInDown.delay(100).duration(400).springify()}>
    <View style={styles.monthSelector}>
      <Pressable
        onPress={() => {
          const prev = Math.max(1, activeMonth - 1);
          setSelectedMonth(prev);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
        disabled={activeMonth <= 1}
        style={[styles.monthButton, { opacity: activeMonth <= 1 ? 0.3 : 1 }]}
      >
        <Feather name={I18nManager.isRTL ? "chevron-right" : "chevron-left"} size={24} color={theme.text} />
      </Pressable>

      <View style={styles.monthDisplay}>
        <ThemedText type="h3">الشهر {activeMonth}</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          من {jam3eya.totalMonths} شهر
        </ThemedText>
      </View>

      <Pressable
        onPress={() => {
          const next = Math.min(jam3eya.totalMonths, activeMonth + 1);
          setSelectedMonth(next);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
        disabled={activeMonth >= jam3eya.totalMonths}
        style={[styles.monthButton, { opacity: activeMonth >= jam3eya.totalMonths ? 0.3 : 1 }]}
      >
        <Feather name={I18nManager.isRTL ? "chevron-left" : "chevron-right"} size={24} color={theme.text} />
      </Pressable>
    </View>
    </Animated.View>
  );

  const renderStats = () => {
    const paidCount = monthPayments.filter((p) => p.paid).length;
    const totalCount = monthPayments.length;
    const paidAmount = monthPayments.filter((p) => p.paid).reduce((sum, p) => sum + (jam3eya?.monthlyAmount || 0) * (p.member?.shares || 1), 0);
    const totalAmount = monthPayments.reduce((sum, p) => sum + (jam3eya?.monthlyAmount || 0) * (p.member?.shares || 1), 0);

    return (
      <Animated.View entering={FadeInDown.delay(200).duration(400).springify()}>
      <View style={[styles.statsRow, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <View style={styles.statItem}>
          <ThemedText type="h3" style={{ color: theme.success }}>
            {paidCount}
          </ThemedText>
          <ThemedText type="tiny" style={{ color: theme.textSecondary }}>
            مدفوع
          </ThemedText>
        </View>
        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
        <View style={styles.statItem}>
          <ThemedText type="h3" style={{ color: theme.error }}>
            {totalCount - paidCount}
          </ThemedText>
          <ThemedText type="tiny" style={{ color: theme.textSecondary }}>
            غير مدفوع
          </ThemedText>
        </View>
        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
        <View style={styles.statItem}>
          <ThemedText type="h3" style={{ color: theme.primary }}>
            {paidAmount.toLocaleString("ar-SA")}
          </ThemedText>
          <ThemedText type="tiny" style={{ color: theme.textSecondary }}>
            ر.س محصلة
          </ThemedText>
        </View>
      </View>
      </Animated.View>
    );
  };

  const renderItem = ({ item, index }: { item: PaymentWithMember; index: number }) => (
    <PaymentCard
      memberName={item.member.name}
      memberImage={item.member.profileImage}
      monthNumber={item.monthNumber}
      paid={item.paid}
      paidAt={item.paidAt}
      amount={(jam3eya?.monthlyAmount || 0) * (item.member?.shares || 1)}
      onToggle={() => handleToggle(item)}
      isAdmin={isAdmin}
      index={index}
    />
  );

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-payments.png")}
      title="لا توجد مدفوعات"
      description="أضف أعضاء للجمعية لتظهر المدفوعات"
    />
  );

  const renderLoading = () => (
    <View style={styles.loadingContainer}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={[styles.skeletonCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
          <CardSkeleton />
        </View>
      ))}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <FlatList
        data={isLoading ? [] : monthPayments}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={
          <>
            {renderMonthSelector()}
            {monthPayments.length > 0 ? renderStats() : null}
          </>
        }
        ListEmptyComponent={isLoading ? renderLoading : renderEmpty}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl,
          },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    flexGrow: 1,
  },
  monthSelector: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  monthButton: {
    padding: Spacing.sm,
  },
  monthDisplay: {
    alignItems: "center",
  },
  statsRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-around",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  statItem: {
    alignItems: "center",
  },
  statDivider: {
    width: 1,
    height: 40,
  },
  separator: {
    height: Spacing.md,
  },
  loadingContainer: {
    gap: Spacing.md,
  },
  skeletonCard: {
    borderRadius: BorderRadius.md,
  },
});
