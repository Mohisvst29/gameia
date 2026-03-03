import React, { useState } from "react";
import { StyleSheet, View, ScrollView, RefreshControl, I18nManager, Image, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { useJam3eya, formatMonthDate } from "@/contexts/Jam3eyaContext";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

const GOLD = "#D4A017";

interface RecipientInfo {
  memberId: string;
  memberName: string;
  profileImage: string | null;
  shares: number;
  shareIndex: number;
  totalMemberShares: number;
}

interface ScheduleEntry {
  monthNumber: number;
  recipients: RecipientInfo[];
}

export default function ScheduleScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    jam3eya,
    members,
    payments,
    payouts,
    isLoading,
    getCurrentMonth,
    getMonthRecipient,
    getMonthRecipients,
    markPayoutReceived,
    refreshData,
  } = useJam3eya();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const [refreshing, setRefreshing] = React.useState(false);
  const [deliveryLoading, setDeliveryLoading] = useState<string | null>(null);
  const isAdmin = user?.role === "admin";

  const currentMonth = getCurrentMonth();

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  const getScheduleStatus = (monthNumber: number): "paid" | "current" | "upcoming" | "unpaid" => {
    if (monthNumber < currentMonth) {
      const monthPayments = payments.filter((p) => p.monthNumber === monthNumber);
      const allPaid = monthPayments.length > 0 && monthPayments.every((p) => p.paid);
      return allPaid ? "paid" : "unpaid";
    }
    if (monthNumber === currentMonth) return "current";
    return "upcoming";
  };

  const totalShares = members
    .filter((m) => m.status === "active")
    .reduce((sum, m) => sum + (m.shares || 1), 0);
  const totalAmount = jam3eya ? jam3eya.monthlyAmount * totalShares : 0;

  const isPayoutDelivered = (memberId: string, monthNumber: number) => {
    return payouts.some(
      (p) => p.memberId === memberId && p.monthNumber === monthNumber && p.received
    );
  };

  const handleDelivery = async (memberId: string, monthNumber: number) => {
    const key = `${memberId}-${monthNumber}`;
    setDeliveryLoading(key);
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await markPayoutReceived(memberId, monthNumber);
    } catch (e) {
    } finally {
      setDeliveryLoading(null);
    }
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

  const scheduleEntries: ScheduleEntry[] = [];
  for (let month = 1; month <= jam3eya.totalMonths; month++) {
    const monthRecipients = getMonthRecipients(month);
    if (monthRecipients.length > 0) {
      scheduleEntries.push({
        monthNumber: month,
        recipients: monthRecipients.map((r) => ({
          memberId: r.member.id,
          memberName: r.member.name,
          profileImage: r.member.profileImage || null,
          shares: r.member.shares || 1,
          shareIndex: r.shareIndex,
          totalMemberShares: r.totalMemberShares,
        })),
      });
    } else {
      scheduleEntries.push({
        monthNumber: month,
        recipients: [{
          memberId: "",
          memberName: "—",
          profileImage: null,
          shares: 1,
          shareIndex: 0,
          totalMemberShares: 1,
        }],
      });
    }
  }

  const renderLegend = () => (
    <View style={[styles.legendContainer, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
      <ThemedText type="h4" style={styles.legendTitle}>دليل الألوان</ThemedText>
      <View style={styles.legendItems}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
          <ThemedText type="small">تم الدفع والاستلام</ThemedText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.warning }]} />
          <ThemedText type="small">الشهر الحالي</ThemedText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.textMuted }]} />
          <ThemedText type="small">قادم</ThemedText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.error }]} />
          <ThemedText type="small">متأخر</ThemedText>
        </View>
      </View>
    </View>
  );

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
      <Animated.View entering={FadeInDown.delay(100).duration(500).springify()}>
        {renderLegend()}
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(250).duration(500).springify()}>
      <View style={[styles.scheduleTable, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <ThemedText type="h4" style={styles.tableTitle}>
          جدول الاستلام الشهري
        </ThemedText>

        {scheduleEntries.length === 0 ? (
          <View style={styles.emptyTable}>
            <Feather name="users" size={48} color={theme.textMuted} />
            <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
              لا يوجد أعضاء بعد
            </ThemedText>
          </View>
        ) : (
          <View style={styles.tableContent}>
            {scheduleEntries.map((entry, entryIdx) => {
              const status = getScheduleStatus(entry.monthNumber);
              const dateLabel = formatMonthDate(jam3eya.startDate, entry.monthNumber);
              const hasMultipleRecipients = entry.recipients.length > 1;
              const statusColor = status === "paid" ? theme.success : status === "current" ? theme.warning : status === "unpaid" ? theme.error : theme.textMuted;
              const statusIcon = status === "paid" ? "check-circle" : status === "current" ? "clock" : status === "unpaid" ? "alert-circle" : "circle";
              const statusLabel = status === "paid" ? "تم" : status === "current" ? "الآن" : status === "unpaid" ? "متأخر" : "قادم";

              return (
                <View
                  key={entry.monthNumber}
                  style={[
                    styles.tableRow,
                    { borderBottomColor: theme.border },
                  ]}
                >
                  <View style={styles.rowContent}>
                    <View style={styles.rowHeader}>
                      <ThemedText type="small" style={{ color: GOLD, fontWeight: "600" }}>
                        {dateLabel}
                      </ThemedText>
                      <View style={styles.rowHeaderRight}>
                        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}>
                          <Feather name={statusIcon as any} size={14} color={statusColor} />
                          <ThemedText type="tiny" style={{ color: statusColor, marginStart: Spacing.xs }}>
                            {statusLabel}
                          </ThemedText>
                        </View>
                        <ThemedText type="small" style={{ color: theme.primary, fontWeight: "600" }}>
                          {totalAmount.toLocaleString("ar-SA")} ر.س
                        </ThemedText>
                      </View>
                    </View>

                    {hasMultipleRecipients ? (
                      <View style={[styles.multiRecipientContainer, { backgroundColor: `${theme.info}06`, borderColor: `${theme.info}20` }]}>
                        <View style={[styles.sharedBadge, { backgroundColor: `${theme.info}15` }]}>
                          <Feather name="users" size={12} color={theme.info} />
                          <ThemedText type="tiny" style={{ color: theme.info, fontWeight: "700", marginStart: 4 }}>
                            استلام مشترك ({entry.recipients.length} أعضاء)
                          </ThemedText>
                        </View>
                        {entry.recipients.map((r, idx) => {
                          const delivered = isPayoutDelivered(r.memberId, entry.monthNumber);
                          const loadingKey = `${r.memberId}-${entry.monthNumber}`;
                          return (
                            <View key={`${r.memberId}-${idx}`} style={styles.recipientRow}>
                              {r.profileImage ? (
                                <Image source={{ uri: r.profileImage }} style={styles.avatarImage} />
                              ) : (
                                <View style={[styles.avatar, { backgroundColor: `${theme.primary}15` }]}>
                                  <ThemedText type="body" style={{ color: theme.primary, fontWeight: "600" }}>
                                    {r.memberName !== "—" ? r.memberName.charAt(0) : "—"}
                                  </ThemedText>
                                </View>
                              )}
                              <View style={styles.recipientDetailsWithBtn}>
                                <View style={{ flex: 1 }}>
                                  <ThemedText type="body" style={{ fontWeight: "600" }}>
                                    {r.memberName}
                                  </ThemedText>
                                  <View style={[styles.sharesBadge, { backgroundColor: `${theme.info}15` }]}>
                                    <ThemedText type="tiny" style={{ color: theme.info, fontWeight: "600" }}>
                                      {r.shares === 0.5 ? "نصف فرد" : `${r.shares} حصة`}
                                    </ThemedText>
                                  </View>
                                </View>
                                {isAdmin && r.memberId !== "—" ? (
                                  delivered ? (
                                    <View style={[styles.deliveredBadge, { backgroundColor: `${theme.success}15` }]}>
                                      <Feather name="check-circle" size={14} color={theme.success} />
                                      <ThemedText type="tiny" style={{ color: theme.success, fontWeight: "700", marginStart: 4 }}>
                                        تم التسليم
                                      </ThemedText>
                                    </View>
                                  ) : (
                                    <Pressable
                                      onPress={() => handleDelivery(r.memberId, entry.monthNumber)}
                                      disabled={deliveryLoading === loadingKey}
                                      testID={`btn-deliver-${r.memberId}-${entry.monthNumber}`}
                                    >
                                      <LinearGradient
                                        colors={[theme.success, "#16A34A"]}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.deliverButton}
                                      >
                                        {deliveryLoading === loadingKey ? (
                                          <ActivityIndicator size="small" color="#fff" />
                                        ) : (
                                          <>
                                            <Feather name="check" size={14} color="#fff" />
                                            <ThemedText type="tiny" style={{ color: "#fff", fontWeight: "700", marginStart: 4 }}>
                                              تسليم
                                            </ThemedText>
                                          </>
                                        )}
                                      </LinearGradient>
                                    </Pressable>
                                  )
                                ) : null}
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    ) : (
                      <View style={styles.singleRecipientWrapper}>
                        <View style={styles.singleRecipient}>
                          {entry.recipients[0].profileImage ? (
                            <Image source={{ uri: entry.recipients[0].profileImage }} style={styles.avatarImage} />
                          ) : (
                            <View style={[styles.avatar, { backgroundColor: `${theme.primary}15` }]}>
                              <ThemedText type="body" style={{ color: theme.primary, fontWeight: "600" }}>
                                {entry.recipients[0].memberName !== "—" ? entry.recipients[0].memberName.charAt(0) : "—"}
                              </ThemedText>
                            </View>
                          )}
                          <View style={styles.recipientDetails}>
                            <View style={styles.memberNameRow}>
                              <ThemedText type="body" style={{ fontWeight: "600" }}>
                                {entry.recipients[0].memberName}
                              </ThemedText>
                              {entry.recipients[0].totalMemberShares > 1 ? (
                                <View style={[styles.shareIndexBadge, { backgroundColor: `${GOLD}20` }]}>
                                  <ThemedText type="tiny" style={{ color: GOLD, fontWeight: "700" }}>
                                    الفرد {entry.recipients[0].shareIndex + 1}
                                  </ThemedText>
                                </View>
                              ) : null}
                            </View>
                          </View>
                        </View>
                        {isAdmin && entry.recipients[0].memberId !== "—" ? (
                          (() => {
                            const delivered = isPayoutDelivered(entry.recipients[0].memberId, entry.monthNumber);
                            const loadingKey = `${entry.recipients[0].memberId}-${entry.monthNumber}`;
                            return delivered ? (
                              <View style={[styles.deliveredBadge, { backgroundColor: `${theme.success}15` }]}>
                                <Feather name="check-circle" size={14} color={theme.success} />
                                <ThemedText type="tiny" style={{ color: theme.success, fontWeight: "700", marginStart: 4 }}>
                                  تم التسليم
                                </ThemedText>
                              </View>
                            ) : (
                              <Pressable
                                onPress={() => handleDelivery(entry.recipients[0].memberId, entry.monthNumber)}
                                disabled={deliveryLoading === loadingKey}
                                testID={`btn-deliver-${entry.recipients[0].memberId}-${entry.monthNumber}`}
                              >
                                <LinearGradient
                                  colors={[theme.success, "#16A34A"]}
                                  start={{ x: 0, y: 0 }}
                                  end={{ x: 1, y: 0 }}
                                  style={styles.deliverButton}
                                >
                                  {deliveryLoading === loadingKey ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                  ) : (
                                    <>
                                      <Feather name="check" size={14} color="#fff" />
                                      <ThemedText type="tiny" style={{ color: "#fff", fontWeight: "700", marginStart: 4 }}>
                                        تسليم
                                      </ThemedText>
                                    </>
                                  )}
                                </LinearGradient>
                              </Pressable>
                            );
                          })()
                        ) : null}
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(400).duration(500).springify()}>
      <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <ThemedText type="h4" style={styles.summaryTitle}>ملخص الجمعية</ThemedText>
        <View style={styles.summaryRow}>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            إجمالي المبلغ
          </ThemedText>
          <ThemedText type="h3" style={{ color: theme.primary }}>
            {(totalAmount * jam3eya.totalMonths).toLocaleString("ar-SA")} ر.س
          </ThemedText>
        </View>
        <View style={styles.summaryRow}>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            المبلغ الشهري للعضو
          </ThemedText>
          <ThemedText type="body">
            {jam3eya.monthlyAmount.toLocaleString("ar-SA")} ر.س
          </ThemedText>
        </View>
        <View style={styles.summaryRow}>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            مدة الجمعية
          </ThemedText>
          <ThemedText type="body">
            {jam3eya.totalMonths} شهر
          </ThemedText>
        </View>
        <View style={styles.summaryRow}>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            تاريخ البداية
          </ThemedText>
          <ThemedText type="body" style={{ color: GOLD }}>
            {formatMonthDate(jam3eya.startDate, 1)}
          </ThemedText>
        </View>
        <View style={styles.summaryRow}>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            تاريخ النهاية
          </ThemedText>
          <ThemedText type="body" style={{ color: GOLD }}>
            {formatMonthDate(jam3eya.startDate, jam3eya.totalMonths)}
          </ThemedText>
        </View>
      </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  legendContainer: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  legendTitle: {
    marginBottom: Spacing.md,
  },
  legendItems: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    flexWrap: "wrap",
    gap: Spacing.lg,
  },
  legendItem: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  scheduleTable: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  tableTitle: {
    marginBottom: Spacing.lg,
  },
  emptyTable: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
  },
  tableContent: {},
  tableRow: {
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  rowContent: {
    gap: Spacing.sm,
  },
  rowHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowHeaderRight: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  singleRecipientWrapper: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  singleRecipient: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  multiRecipientContainer: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sharedBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    alignSelf: I18nManager.isRTL ? "flex-end" : "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  recipientRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  recipientDetails: {
    flex: 1,
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  recipientDetailsWithBtn: {
    flex: 1,
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  deliverButton: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    gap: 2,
  },
  deliveredBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  sharesBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  memberNameRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.xs,
    flexWrap: "wrap",
  },
  shareIndexBadge: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: 1,
    borderRadius: BorderRadius.full,
  },
  statusBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  summaryTitle: {
    marginBottom: Spacing.lg,
  },
  summaryRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
});
