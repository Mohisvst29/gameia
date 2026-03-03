import React from "react";
import { StyleSheet, View, ScrollView, RefreshControl, I18nManager } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { useJam3eya, formatMonthDate } from "@/contexts/Jam3eyaContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

const GOLD = "#D4A017";

export default function ReportsScreen() {
  const { theme } = useTheme();
  const { jam3eya, members, payments, payouts, isLoading, getCurrentMonth, refreshData } =
    useJam3eya();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const [refreshing, setRefreshing] = React.useState(false);

  const currentMonth = getCurrentMonth();

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  if (!jam3eya) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
        <EmptyState
          image={require("../../assets/images/empty-jam3eya.png")}
          title="لا توجد جمعية"
          description="قم بإنشاء جمعية أولاً لعرض التقارير"
        />
      </View>
    );
  }

  const getMemberShares = (memberId: string): number => {
    const member = members.find((m) => m.id === memberId);
    return member ? (member.shares || 1) : 1;
  };

  const totalExpected = payments.reduce((sum, p) => sum + jam3eya.monthlyAmount * getMemberShares(p.memberId), 0);
  const totalPaid = payments.filter((p) => p.paid).reduce((sum, p) => sum + jam3eya.monthlyAmount * getMemberShares(p.memberId), 0);
  const paymentRate = totalExpected > 0 ? (totalPaid / totalExpected) * 100 : 0;

  const totalMonthlyPot = members
    .filter((m) => m.status === "active")
    .reduce((sum, m) => sum + jam3eya.monthlyAmount * (m.shares || 1), 0);

  const monthlyReports = Array.from({ length: jam3eya.totalMonths }, (_, i) => {
    const monthNumber = i + 1;
    const monthPayments = payments.filter((p) => p.monthNumber === monthNumber);
    const paidPayments = monthPayments.filter((p) => p.paid);
    const paidCount = paidPayments.length;
    const unpaidCount = monthPayments.length - paidCount;
    const collectedAmount = paidPayments.reduce((sum, p) => sum + jam3eya.monthlyAmount * getMemberShares(p.memberId), 0);
    const expectedAmount = monthPayments.reduce((sum, p) => sum + jam3eya.monthlyAmount * getMemberShares(p.memberId), 0);
    const payout = payouts.find((p) => p.monthNumber === monthNumber);
    const recipient = payout
      ? members.find((m) => m.id === payout.memberId)
      : members.find((m) => m.payoutOrders?.includes(monthNumber));

    return {
      monthNumber,
      paidCount,
      unpaidCount,
      collectedAmount,
      expectedAmount,
      recipient,
      received: payout?.received || false,
      isCurrent: monthNumber === currentMonth,
      isPast: monthNumber < currentMonth,
    };
  });

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
    >
      <View style={[styles.overviewCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <ThemedText type="h3" style={styles.sectionTitle}>
          نظرة عامة
        </ThemedText>

        <View style={styles.overviewGrid}>
          <View style={styles.overviewItem}>
            <View style={[styles.overviewIcon, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="dollar-sign" size={24} color={theme.primary} />
            </View>
            <ThemedText type="h2" style={{ color: theme.primary }}>
              {totalPaid.toLocaleString("ar-SA")}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              ر.س محصلة
            </ThemedText>
          </View>

          <View style={styles.overviewItem}>
            <View style={[styles.overviewIcon, { backgroundColor: `${theme.info}15` }]}>
              <Feather name="target" size={24} color={theme.info} />
            </View>
            <ThemedText type="h2" style={{ color: theme.info }}>
              {totalExpected.toLocaleString("ar-SA")}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              ر.س متوقعة
            </ThemedText>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              نسبة التحصيل
            </ThemedText>
            <ThemedText type="body" style={{ color: theme.primary, fontWeight: "600" }}>
              {paymentRate.toFixed(0)}%
            </ThemedText>
          </View>
          <View style={[styles.progressBar, { backgroundColor: theme.backgroundSecondary }]}>
            <View
              style={[
                styles.progressFill,
                { backgroundColor: theme.primary, width: `${Math.min(100, paymentRate)}%` },
              ]}
            />
          </View>
        </View>
      </View>

      <ThemedText type="h3" style={styles.monthlyTitle}>
        التقارير الشهرية
      </ThemedText>

      {monthlyReports.map((report) => (
        <View
          key={report.monthNumber}
          style={[
            styles.monthCard,
            { backgroundColor: theme.backgroundDefault },
            report.isCurrent && { borderColor: theme.warning, borderWidth: 2 },
            Shadows.card,
          ]}
        >
          <View style={styles.monthHeader}>
            <View style={styles.monthInfo}>
              <ThemedText type="h4">{formatMonthDate(jam3eya.startDate, report.monthNumber)}</ThemedText>
              {report.isCurrent ? (
                <View style={[styles.currentBadge, { backgroundColor: `${theme.warning}20` }]}>
                  <ThemedText type="tiny" style={{ color: theme.warning }}>
                    الشهر الحالي
                  </ThemedText>
                </View>
              ) : null}
            </View>
            <View style={styles.recipientInfo}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                المستلم
              </ThemedText>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                {report.recipient?.name || "—"}
              </ThemedText>
            </View>
          </View>

          <View style={[styles.monthDivider, { backgroundColor: theme.border }]} />

          <View style={styles.monthStats}>
            <View style={styles.monthStatItem}>
              <Feather name="check-circle" size={16} color={theme.success} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginHorizontal: Spacing.xs }}>
                مدفوع: {report.paidCount}
              </ThemedText>
            </View>
            <View style={styles.monthStatItem}>
              <Feather name="x-circle" size={16} color={theme.error} />
              <ThemedText type="small" style={{ color: theme.textSecondary, marginHorizontal: Spacing.xs }}>
                غير مدفوع: {report.unpaidCount}
              </ThemedText>
            </View>
            <View style={styles.monthStatItem}>
              <Feather name="credit-card" size={16} color={theme.primary} />
              <ThemedText type="small" style={{ color: theme.primary, marginHorizontal: Spacing.xs, fontWeight: "600" }}>
                {report.collectedAmount.toLocaleString("ar-SA")} ر.س
              </ThemedText>
            </View>
          </View>

          {report.isPast ? (
            <View
              style={[
                styles.statusRow,
                { backgroundColor: report.received ? `${theme.success}10` : `${theme.error}10` },
              ]}
            >
              <Feather
                name={report.received ? "check" : "alert-triangle"}
                size={14}
                color={report.received ? theme.success : theme.error}
              />
              <ThemedText
                type="small"
                style={{ color: report.received ? theme.success : theme.error, marginHorizontal: Spacing.xs }}
              >
                {report.received ? "تم تسليم المبلغ" : "لم يتم التسليم بعد"}
              </ThemedText>
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overviewCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing["2xl"],
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  overviewGrid: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    gap: Spacing.lg,
    marginBottom: Spacing["2xl"],
  },
  overviewItem: {
    flex: 1,
    alignItems: "center",
  },
  overviewIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  progressContainer: {
    marginTop: Spacing.md,
  },
  progressHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  monthlyTitle: {
    marginBottom: Spacing.lg,
  },
  monthCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  monthHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  monthInfo: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  currentBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  recipientInfo: {
    alignItems: I18nManager.isRTL ? "flex-start" : "flex-end",
  },
  monthDivider: {
    height: 1,
    marginVertical: Spacing.md,
  },
  monthStats: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  monthStatItem: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
  },
  statusRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    marginTop: Spacing.md,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
});
