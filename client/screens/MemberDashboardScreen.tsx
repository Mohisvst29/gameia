import React, { useState, useEffect } from "react";
import { StyleSheet, View, ScrollView, RefreshControl, I18nManager, Platform, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp, FadeIn } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useJam3eya, formatMonthDate, type Member, type Jam3eya } from "@/contexts/Jam3eyaContext";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { Spacing, Shadows, BorderRadius } from "@/constants/theme";

const GOLD = "#D4A017";

function getSharesLabel(shares: number): string {
  if (shares === 0.5) return "نصف فرد";
  if (shares === 1) return "فرد كامل";
  if (shares === 1.5) return "فرد ونصف";
  if (shares === 2) return "فردين";
  if (shares === 2.5) return "فردين ونصف";
  if (shares === 3) return "ثلاثة أفراد";
  return `${shares} فرد`;
}

function getEndDateFormatted(startDate: string, totalMonths: number): string {
  return formatMonthDate(startDate, totalMonths);
}

export default function MemberDashboardScreen() {
  const { theme } = useTheme();
  const { user, switchMemberJam3eya } = useAuth();
  const {
    activeJam3eya,
    members,
    payments,
    payouts,
    isLoading,
    getCurrentMonth,
    getTotalMonthlyAmount,
    getMemberMonthlyAmount,
    setActiveJam3eya,
    refreshData,
  } = useJam3eya();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const [refreshing, setRefreshing] = useState(false);
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);
  const [otherJam3eyas, setOtherJam3eyas] = useState<Jam3eya[]>([]);

  useEffect(() => {
    if (user?.jam3eyaId && activeJam3eya?.id !== user.jam3eyaId) {
      setActiveJam3eya(user.jam3eyaId);
    }
  }, [user?.jam3eyaId, activeJam3eya?.id]);

  const currentMember = members.find((m) => m.id === user?.memberId);
  const currentMonth = getCurrentMonth();
  const totalMonthlyAmount = getTotalMonthlyAmount();
  const totalShares = members.filter((m) => m.status === "active").reduce((sum, m) => sum + (m.shares || 1), 0);

  const memberShares = currentMember?.shares || 1;
  const memberMonthlyAmount = currentMember ? getMemberMonthlyAmount(currentMember) : (activeJam3eya?.monthlyAmount || 0);
  const fullJam3eyaAmount = activeJam3eya ? totalMonthlyAmount * activeJam3eya.totalMonths : 0;

  const memberPayments = payments.filter((p) => p.memberId === user?.memberId);
  const memberPayouts = payouts.filter((p) => p.memberId === user?.memberId);

  const payoutOrders = currentMember?.payoutOrders || [];
  const paidMonths = memberPayments.filter((p) => p.paid).length;
  const totalDueMonths = Math.min(currentMonth, activeJam3eya?.totalMonths || 0);
  const unpaidDueMonths = memberPayments.filter((p) => !p.paid && p.monthNumber <= currentMonth).length;

  useEffect(() => {
    loadOtherJam3eyas();
  }, [user?.phone, user?.jam3eyaId]);

  const loadOtherJam3eyas = async () => {
    if (!user?.phone || !user?.jam3eyaId || !isSupabaseConfigured()) return;
    try {
      const { data: otherMemberRecords } = await supabase
        .from("members")
        .select("jam3eya_id")
        .eq("phone", user.phone)
        .neq("jam3eya_id", user.jam3eyaId);

      if (otherMemberRecords && otherMemberRecords.length > 0) {
        const otherIds = otherMemberRecords.map((m: any) => m.jam3eya_id);
        const { data: otherJam3eyasData } = await supabase
          .from("jam3eyas")
          .select("*")
          .in("id", otherIds);

        if (otherJam3eyasData) {
          setOtherJam3eyas(
            otherJam3eyasData.map((j: any) => ({
              id: j.id,
              title: j.title,
              monthlyAmount: Number(j.monthly_amount),
              totalMonths: j.total_months,
              startDate: j.start_date,
              createdAt: j.created_at,
            }))
          );
        }
      } else {
        setOtherJam3eyas([]);
      }
    } catch (error) {
      console.error("Error loading other jam3eyas:", error);
    }
  };

  const handleSwitchJam3eya = async (jam3eyaId: string) => {
    setSwitchingTo(jam3eyaId);
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await switchMemberJam3eya(jam3eyaId);
      await refreshData();
    } catch (e) {
    } finally {
      setSwitchingTo(null);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    await loadOtherJam3eyas();
    setRefreshing(false);
  };

  const getPaymentForMonth = (monthNum: number) => {
    return memberPayments.find((p) => p.monthNumber === monthNum);
  };

  const getPayoutForMonth = (monthNum: number) => {
    return memberPayouts.find((p) => p.monthNumber === monthNum);
  };

  const isPayoutMonth = (monthNum: number): boolean => {
    return payoutOrders.includes(monthNum);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: Platform.OS === "web" ? Spacing["3xl"] : headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
      }
    >
      <Animated.View entering={FadeInDown.delay(100).duration(500).springify()} style={styles.welcomeSection}>
        <View style={styles.welcomeRow}>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <ThemedText type="h2" style={{ color: "#fff" }}>
              {user?.name?.charAt(0) || "م"}
            </ThemedText>
          </View>
          <View style={styles.welcomeInfo}>
            <ThemedText type="small" style={{ color: theme.textMuted }}>
              مرحباً
            </ThemedText>
            <ThemedText type="h3" style={{ fontWeight: "700" }}>
              {user?.name}
            </ThemedText>
            {memberShares !== 1 ? (
              <View style={[styles.sharesBadge, { backgroundColor: `${GOLD}20` }]}>
                <ThemedText type="tiny" style={{ color: GOLD, fontWeight: "700" }}>
                  {getSharesLabel(memberShares)}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </Animated.View>

      {activeJam3eya ? (
        <>
          <Animated.View entering={FadeInDown.delay(200).duration(500).springify()}>
          <Card style={styles.jam3eyaMainCard}>
            <View style={styles.jam3eyaHeader}>
              <ThemedText type="h4" style={styles.jam3eyaTitle}>
                الجمعية الحالية
              </ThemedText>
              <View style={[styles.activeBadge, { backgroundColor: `${theme.success}20` }]}>
                <View style={[styles.activeDot, { backgroundColor: theme.success }]} />
                <ThemedText type="tiny" style={{ color: theme.success }}>
                  نشطة
                </ThemedText>
              </View>
            </View>

            <View style={[styles.jam3eyaNameCard, { backgroundColor: theme.backgroundSecondary }]}>
              <View style={[styles.jam3eyaIcon, { backgroundColor: `${theme.primary}20` }]}>
                <Feather name="users" size={22} color={theme.primary} />
              </View>
              <ThemedText type="h3" style={{ flex: 1 }}>
                {activeJam3eya.title}
              </ThemedText>
            </View>

            <View style={styles.jam3eyaStatsGrid}>
              <View style={styles.jam3eyaStatItem}>
                <ThemedText type="tiny" style={{ color: theme.textMuted }}>قسط الفرد</ThemedText>
                <ThemedText type="h4" style={{ color: theme.primary }}>
                  {activeJam3eya.monthlyAmount.toLocaleString("ar-SA")} ر.س
                </ThemedText>
              </View>
              <View style={[styles.jam3eyaStatDivider, { backgroundColor: theme.border }]} />
              <View style={styles.jam3eyaStatItem}>
                <ThemedText type="tiny" style={{ color: theme.textMuted }}>عدد الأشهر</ThemedText>
                <ThemedText type="h4" style={{ color: theme.info }}>
                  {activeJam3eya.totalMonths} شهر
                </ThemedText>
              </View>
              <View style={[styles.jam3eyaStatDivider, { backgroundColor: theme.border }]} />
              <View style={styles.jam3eyaStatItem}>
                <ThemedText type="tiny" style={{ color: theme.textMuted }}>الأعضاء</ThemedText>
                <ThemedText type="h4" style={{ color: theme.success }}>
                  {members.length}
                </ThemedText>
              </View>
            </View>

            <View style={[styles.dateRow, { borderTopColor: theme.border }]}>
              <View style={styles.dateItem}>
                <Feather name="calendar" size={14} color={theme.textMuted} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  البداية: {formatMonthDate(activeJam3eya.startDate, 1)}
                </ThemedText>
              </View>
              <View style={styles.dateItem}>
                <Feather name="flag" size={14} color={theme.textMuted} />
                <ThemedText type="small" style={{ color: theme.textSecondary }}>
                  النهاية: {getEndDateFormatted(activeJam3eya.startDate, activeJam3eya.totalMonths)}
                </ThemedText>
              </View>
            </View>
          </Card>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(300).duration(500).springify()}>
          <View style={styles.memberStatsGrid}>
            <View style={[styles.memberStatCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
              <View style={[styles.memberStatIcon, { backgroundColor: `${theme.primary}15` }]}>
                <Feather name="credit-card" size={18} color={theme.primary} />
              </View>
              <ThemedText type="tiny" style={{ color: theme.textMuted }}>قسطك الشهري</ThemedText>
              <ThemedText type="h4" style={{ color: theme.primary }}>
                {memberMonthlyAmount.toLocaleString("ar-SA")} ر.س
              </ThemedText>
            </View>

            <View style={[styles.memberStatCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
              <View style={[styles.memberStatIcon, { backgroundColor: `${theme.success}15` }]}>
                <Feather name="check-circle" size={18} color={theme.success} />
              </View>
              <ThemedText type="tiny" style={{ color: theme.textMuted }}>أقساط مدفوعة</ThemedText>
              <ThemedText type="h4" style={{ color: theme.success }}>
                {paidMonths} من {activeJam3eya.totalMonths}
              </ThemedText>
            </View>

            <View style={[styles.memberStatCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
              <View style={[styles.memberStatIcon, { backgroundColor: `${theme.warning}15` }]}>
                <Feather name="calendar" size={18} color={theme.warning} />
              </View>
              <ThemedText type="tiny" style={{ color: theme.textMuted }}>الشهر الحالي</ThemedText>
              <ThemedText type="h4" style={{ color: theme.warning }}>
                {formatMonthDate(activeJam3eya.startDate, currentMonth)}
              </ThemedText>
            </View>

            <View style={[styles.memberStatCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
              <View style={[styles.memberStatIcon, { backgroundColor: unpaidDueMonths > 0 ? `${theme.error}15` : `${theme.success}15` }]}>
                <Feather name={unpaidDueMonths > 0 ? "alert-circle" : "check"} size={18} color={unpaidDueMonths > 0 ? theme.error : theme.success} />
              </View>
              <ThemedText type="tiny" style={{ color: theme.textMuted }}>أقساط متأخرة</ThemedText>
              <ThemedText type="h4" style={{ color: unpaidDueMonths > 0 ? theme.error : theme.success }}>
                {unpaidDueMonths > 0 ? unpaidDueMonths : "لا يوجد"}
              </ThemedText>
            </View>
          </View>
          </Animated.View>

          {payoutOrders.length > 0 ? (
            <Animated.View entering={FadeInUp.delay(400).duration(500).springify()}>
            <View style={styles.payoutSection}>
              <ThemedText type="h4" style={styles.sectionTitle}>
                موعد استلامك
              </ThemedText>
              {payoutOrders.map((order, index) => {
                const payout = getPayoutForMonth(order);
                const received = payout?.received || false;
                const isPast = order < currentMonth;
                const isCurrent = order === currentMonth;

                return (
                  <View
                    key={`payout-${order}-${index}`}
                    style={[
                      styles.payoutCard,
                      {
                        backgroundColor: received ? `${theme.success}15` : isCurrent ? GOLD : `${GOLD}15`,
                        borderColor: received ? theme.success : GOLD,
                      },
                    ]}
                  >
                    <View style={styles.payoutContent}>
                      <View style={[styles.payoutIconBox, { backgroundColor: received ? `${theme.success}30` : "rgba(255,255,255,0.2)" }]}>
                        <Feather
                          name={received ? "check-circle" : "award"}
                          size={24}
                          color={received ? theme.success : isCurrent ? "#fff" : GOLD}
                        />
                      </View>
                      <View style={styles.payoutInfo}>
                        {payoutOrders.length > 1 ? (
                          <ThemedText type="tiny" style={{ color: received ? theme.success : isCurrent ? "rgba(255,255,255,0.8)" : GOLD }}>
                            الفرد {index + 1}
                          </ThemedText>
                        ) : null}
                        <ThemedText type="small" style={{ color: received ? theme.success : isCurrent ? "rgba(255,255,255,0.8)" : GOLD }}>
                          الشهر {order} من {activeJam3eya.totalMonths}
                        </ThemedText>
                        <ThemedText type="h3" style={{ color: received ? theme.success : isCurrent ? "#fff" : GOLD, fontWeight: "700" }}>
                          {formatMonthDate(activeJam3eya.startDate, order)}
                        </ThemedText>
                      </View>
                    </View>
                    <View style={[styles.payoutStatusBadge, { backgroundColor: received ? `${theme.success}30` : isPast ? `${theme.error}30` : "rgba(255,255,255,0.15)" }]}>
                      <Feather
                        name={received ? "check" : isPast ? "x" : "clock"}
                        size={14}
                        color={received ? theme.success : isPast ? theme.error : isCurrent ? "#fff" : GOLD}
                      />
                      <ThemedText type="tiny" style={{
                        color: received ? theme.success : isPast ? theme.error : isCurrent ? "#fff" : GOLD,
                        fontWeight: "600",
                        marginStart: 4,
                      }}>
                        {received ? "تم الاستلام" : isPast ? "لم يتم" : isCurrent ? "هذا الشهر" : "قادم"}
                      </ThemedText>
                    </View>
                  </View>
                );
              })}
            </View>
            </Animated.View>
          ) : null}

          {fullJam3eyaAmount > 0 ? (
            <Animated.View entering={FadeIn.delay(500).duration(500)}>
            <View style={[styles.totalAmountCard, { backgroundColor: `${GOLD}12`, borderColor: `${GOLD}30` }]}>
              <View style={styles.totalAmountContent}>
                <View style={[styles.totalAmountIcon, { backgroundColor: `${GOLD}20` }]}>
                  <Feather name="dollar-sign" size={18} color={GOLD} />
                </View>
                <View style={styles.totalAmountText}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>مبلغ الجمعية الكامل</ThemedText>
                  <ThemedText type="h3" style={{ color: GOLD }}>
                    {fullJam3eyaAmount.toLocaleString("ar-SA")} ر.س
                  </ThemedText>
                </View>
              </View>
            </View>
            </Animated.View>
          ) : null}

          <Animated.View entering={FadeInUp.delay(500).duration(500).springify()}>
          <View style={styles.section}>
            <ThemedText type="h4" style={styles.sectionTitle}>
              سجل مدفوعاتك
            </ThemedText>
            {activeJam3eya.totalMonths > 0 ? (
              Array.from({ length: activeJam3eya.totalMonths }, (_, i) => i + 1).map((monthNum) => {
                const payment = getPaymentForMonth(monthNum);
                const paid = payment?.paid || false;
                const isDue = monthNum <= currentMonth;
                const isPayoutMo = isPayoutMonth(monthNum);
                const payout = getPayoutForMonth(monthNum);

                return (
                  <View
                    key={`month-${monthNum}`}
                    style={[
                      styles.paymentItem,
                      { backgroundColor: theme.backgroundDefault },
                      Shadows.card,
                      isPayoutMo ? { borderWidth: 1.5, borderColor: `${GOLD}40` } : null,
                    ]}
                  >
                    <View style={styles.paymentLeft}>
                      <View style={[
                        styles.monthBadge,
                        {
                          backgroundColor: monthNum === currentMonth
                            ? `${theme.warning}20`
                            : paid
                              ? `${theme.success}15`
                              : isDue
                                ? `${theme.error}15`
                                : `${theme.textMuted}10`,
                        },
                      ]}>
                        <ThemedText type="tiny" style={{
                          color: monthNum === currentMonth
                            ? theme.warning
                            : paid
                              ? theme.success
                              : isDue
                                ? theme.error
                                : theme.textMuted,
                          fontWeight: "700",
                        }}>
                          {monthNum}
                        </ThemedText>
                      </View>
                      <View style={styles.paymentDetails}>
                        <ThemedText type="body" style={{ fontWeight: "600" }}>
                          {formatMonthDate(activeJam3eya.startDate, monthNum)}
                        </ThemedText>
                        <ThemedText type="tiny" style={{ color: theme.textMuted }}>
                          {memberMonthlyAmount.toLocaleString("ar-SA")} ر.س
                          {monthNum === currentMonth ? " - الشهر الحالي" : ""}
                        </ThemedText>
                        {isPayoutMo ? (
                          <View style={[styles.payoutMonthBadge, { backgroundColor: `${GOLD}15` }]}>
                            <Feather name="award" size={10} color={GOLD} />
                            <ThemedText type="tiny" style={{ color: GOLD, fontWeight: "600", marginStart: 3 }}>
                              شهر استلامك {payout?.received ? "- تم الاستلام" : ""}
                            </ThemedText>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <View
                      style={[
                        styles.paymentStatusBadge,
                        { backgroundColor: paid ? `${theme.success}15` : isDue ? `${theme.error}15` : `${theme.textMuted}10` },
                      ]}
                    >
                      <Feather
                        name={paid ? "check-circle" : isDue ? "x-circle" : "clock"}
                        size={16}
                        color={paid ? theme.success : isDue ? theme.error : theme.textMuted}
                      />
                      <ThemedText
                        type="small"
                        style={{
                          color: paid ? theme.success : isDue ? theme.error : theme.textMuted,
                          marginStart: 6,
                          fontWeight: "600",
                        }}
                      >
                        {paid ? "مدفوع" : isDue ? "غير مدفوع" : "قادم"}
                      </ThemedText>
                    </View>
                  </View>
                );
              })
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
                <Feather name="inbox" size={40} color={theme.textMuted} />
                <ThemedText type="body" style={{ color: theme.textMuted, marginTop: Spacing.md }}>
                  لا توجد مدفوعات مسجلة بعد
                </ThemedText>
              </View>
            )}
          </View>
          </Animated.View>
        </>
      ) : isLoading ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
          <Feather name="loader" size={40} color={theme.textMuted} />
          <ThemedText type="body" style={{ color: theme.textMuted, marginTop: Spacing.md }}>
            جاري تحميل بيانات الجمعية...
          </ThemedText>
        </View>
      ) : (
        <View style={[styles.emptyCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
          <Feather name="inbox" size={40} color={theme.textMuted} />
          <ThemedText type="body" style={{ color: theme.textMuted, marginTop: Spacing.md }}>
            لا توجد بيانات للجمعية
          </ThemedText>
        </View>
      )}

      {otherJam3eyas.length > 0 ? (
        <Animated.View entering={FadeInUp.delay(600).duration(500).springify()}>
        <View style={styles.section}>
          <ThemedText type="h4" style={styles.sectionTitle}>
            جمعياتك الأخرى
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textMuted, marginBottom: Spacing.md }}>
            اضغط على الجمعية للانتقال إليها
          </ThemedText>
          {otherJam3eyas.map((j, idx) => (
            <Animated.View key={j.id} entering={FadeInDown.delay(650 + idx * 80).duration(400).springify()}>
              <Pressable
                onPress={() => handleSwitchJam3eya(j.id)}
                disabled={switchingTo !== null}
                style={({ pressed }) => [
                  styles.otherJam3eyaCard,
                  { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
                  Shadows.card,
                ]}
                testID={`btn-switch-jam3eya-${j.id}`}
              >
                <View style={[styles.otherJam3eyaIcon, { backgroundColor: `${theme.info}15` }]}>
                  {switchingTo === j.id ? (
                    <ActivityIndicator size="small" color={theme.info} />
                  ) : (
                    <Feather name="users" size={18} color={theme.info} />
                  )}
                </View>
                <View style={styles.otherJam3eyaInfo}>
                  <ThemedText type="body" style={{ fontWeight: "600" }}>
                    {j.title}
                  </ThemedText>
                  <ThemedText type="tiny" style={{ color: theme.textMuted }}>
                    {j.monthlyAmount.toLocaleString("ar-SA")} ر.س / شهر - {j.totalMonths} شهر
                  </ThemedText>
                </View>
                <Feather name="chevron-left" size={20} color={theme.textMuted} />
              </Pressable>
            </Animated.View>
          ))}
        </View>
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  welcomeSection: {
    marginBottom: Spacing.xl,
  },
  welcomeRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeInfo: {
    gap: 2,
    alignItems: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  sharesBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    marginTop: 2,
  },
  jam3eyaMainCard: {
    marginBottom: Spacing.xl,
    padding: Spacing.lg,
  },
  jam3eyaHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  jam3eyaTitle: {
    fontWeight: "600",
  },
  activeBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  jam3eyaNameCard: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  jam3eyaIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  jam3eyaStatsGrid: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  jam3eyaStatItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  jam3eyaStatDivider: {
    width: 1,
    height: 36,
    marginHorizontal: Spacing.xs,
  },
  dateRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  dateItem: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: 6,
  },
  memberStatsGrid: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  memberStatCard: {
    width: "48%",
    flexGrow: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    gap: 4,
  },
  memberStatIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  payoutSection: {
    marginBottom: Spacing.xl,
  },
  payoutCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
    borderWidth: 1.5,
  },
  payoutContent: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  payoutIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  payoutInfo: {
    flex: 1,
    gap: 2,
    alignItems: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  payoutStatusBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    alignSelf: I18nManager.isRTL ? "flex-end" : "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  totalAmountCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.xl,
  },
  totalAmountContent: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  totalAmountIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  totalAmountText: {
    flex: 1,
    alignItems: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  paymentItem: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  paymentLeft: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
    flex: 1,
  },
  monthBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentDetails: {
    flex: 1,
    gap: 2,
    alignItems: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  payoutMonthBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    alignSelf: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  paymentStatusBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  emptyCard: {
    padding: Spacing["3xl"],
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  otherJam3eyaCard: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  otherJam3eyaIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  otherJam3eyaInfo: {
    flex: 1,
    gap: 2,
    alignItems: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
});
