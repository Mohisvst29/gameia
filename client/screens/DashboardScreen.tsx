import React, { useState } from "react";
import { StyleSheet, View, ScrollView, RefreshControl, Pressable, I18nManager, ActivityIndicator, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp, FadeInRight, FadeIn } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { StatCard } from "@/components/StatCard";
import { ScheduleCell } from "@/components/ScheduleCell";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/Button";
import { StatCardSkeleton } from "@/components/LoadingSkeleton";
import { useTheme } from "@/hooks/useTheme";
import { useJam3eya, formatMonthDate } from "@/contexts/Jam3eyaContext";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";

const GOLD = "#D4A017";

export default function DashboardScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const {
    jam3eyas,
    activeJam3eya,
    jam3eya,
    members,
    payments,
    payouts,
    isLoading,
    getCurrentMonth,
    getMonthRecipients,
    getTotalMonthlyAmount,
    markPayoutReceived,
    refreshData,
  } = useJam3eya();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const [refreshing, setRefreshing] = React.useState(false);
  const [deliveryLoading, setDeliveryLoading] = useState<string | null>(null);

  const isAdmin = user?.role === "admin";

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  const handleCreateJam3eya = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("Jam3eya", { mode: "create" });
  };

  const handleManageJam3eyas = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("Jam3eyaList");
  };

  const handleEditJam3eya = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("Jam3eya", { mode: "edit", jam3eyaId: activeJam3eya?.id });
  };

  const currentMonth = getCurrentMonth();
  const currentRecipients = getMonthRecipients(currentMonth);
  const currentRecipientDisplay = currentRecipients.length > 1
    ? currentRecipients.map((r) => r.member.name).join(" + ")
    : currentRecipients.length === 1
    ? currentRecipients[0].member.name
    : "—";
  const totalAmount = getTotalMonthlyAmount();
  const unpaidCount = payments.filter(
    (p) => p.monthNumber === currentMonth && !p.paid
  ).length;

  const currentMonthDate = activeJam3eya ? formatMonthDate(activeJam3eya.startDate, currentMonth) : "";
  const totalJam3eyaFullAmount = activeJam3eya ? totalAmount * activeJam3eya.totalMonths : 0;
  const totalShares = members.filter(m => m.status === "active").reduce((sum, m) => sum + (m.shares || 1), 0);

  const getScheduleStatus = (monthNumber: number) => {
    if (monthNumber < currentMonth) {
      const allPaid = payments
        .filter((p) => p.monthNumber === monthNumber)
        .every((p) => p.paid);
      return allPaid ? "paid" : "unpaid";
    }
    if (monthNumber === currentMonth) return "current";
    return "upcoming";
  };

  const handleMarkDelivered = async (memberId: string) => {
    try {
      setDeliveryLoading(memberId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await markPayoutReceived(memberId, currentMonth);
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setDeliveryLoading(null);
    }
  };

  const isPayoutDelivered = (memberId: string) => {
    return payouts.some(
      (p) => p.memberId === memberId && p.monthNumber === currentMonth && p.received
    );
  };

  if (jam3eyas.length === 0) {
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <EmptyState
          image={require("../../assets/images/empty-jam3eya.png")}
          title="لا توجد جمعيات"
          description="قم بإنشاء جمعية جديدة للبدء في إدارة مدفوعاتك"
          actionLabel={isAdmin ? "إنشاء جمعية جديدة" : undefined}
          onAction={isAdmin ? handleCreateJam3eya : undefined}
        />
      </ScrollView>
    );
  }

  if (isLoading) {
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
      >
        <View style={styles.statsGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <View key={i} style={[styles.statItem, { backgroundColor: theme.backgroundDefault, borderColor: theme.border, borderWidth: 1 }]}>
              <StatCardSkeleton />
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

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
      <Animated.View entering={FadeInDown.duration(400).springify()} style={styles.welcomeSection}>
        <ThemedText type="h2" style={styles.welcomeText}>
          أهلاً {user?.name}
        </ThemedText>
        <Pressable
          onPress={handleManageJam3eyas}
          style={({ pressed }) => [
            styles.jam3eyaSelector,
            {
              backgroundColor: theme.backgroundDefault,
              borderColor: theme.border,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <View style={styles.jam3eyaSelectorContent}>
            <View style={[styles.jam3eyaIcon, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="users" size={18} color={theme.primary} />
            </View>
            <View style={styles.jam3eyaInfo}>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                {activeJam3eya?.title || "اختر جمعية"}
              </ThemedText>
              {jam3eyas.length > 1 ? (
                <ThemedText type="tiny" style={{ color: theme.textMuted }}>
                  {jam3eyas.length} جمعيات
                </ThemedText>
              ) : null}
            </View>
          </View>
          <View style={styles.jam3eyaActions}>
            {isAdmin && activeJam3eya ? (
              <Pressable
                onPress={handleEditJam3eya}
                style={[styles.editBtn, { backgroundColor: `${theme.info}15` }]}
              >
                <Feather name="edit-2" size={14} color={theme.info} />
              </Pressable>
            ) : null}
            <Feather name={I18nManager.isRTL ? "chevron-left" : "chevron-right"} size={20} color={theme.textMuted} />
          </View>
        </Pressable>
      </Animated.View>

      {activeJam3eya ? (
        <>
          <View style={styles.statsGrid}>
            <StatCard
              title="إجمالي المبلغ الشهري"
              value={`${totalAmount.toLocaleString("ar-SA")} ر.س`}
              icon="dollar-sign"
              color={theme.primary}
              index={0}
            />
            <StatCard
              title="قسط الفرد الواحد"
              value={`${activeJam3eya.monthlyAmount.toLocaleString("ar-SA")} ر.س`}
              icon="credit-card"
              color={theme.primaryBlue}
              index={1}
            />
            <StatCard
              title="عدد الأعضاء"
              value={members.length}
              icon="users"
              color={theme.info}
              index={2}
            />
            <StatCard
              title="الشهر الحالي"
              value={currentMonthDate}
              icon="calendar"
              color={theme.warning}
              index={3}
            />
            <StatCard
              title="مستلم هذا الشهر"
              value={currentRecipientDisplay}
              icon={currentRecipients.length > 1 ? "users" : "user-check"}
              color={theme.success}
              index={4}
            />
            <StatCard
              title="إجمالي الأنصبة"
              value={totalShares}
              icon="layers"
              color="#D4A017"
              subtitle={`${members.length} عضو`}
              index={5}
            />
            <StatCard
              title="مبلغ الجمعية الكامل"
              value={`${totalJam3eyaFullAmount.toLocaleString("ar-SA")} ر.س`}
              icon="briefcase"
              color="#D4A017"
              subtitle={`${activeJam3eya.totalMonths} شهر`}
              index={6}
            />
            <StatCard
              title="غير مدفوع"
              value={unpaidCount}
              icon="alert-circle"
              color={unpaidCount > 0 ? theme.error : theme.textMuted}
              subtitle={unpaidCount > 0 ? "عضو لم يدفع بعد" : "الجميع دفع"}
              index={7}
            />
          </View>

          {isAdmin && currentRecipients.length > 0 ? (
            <Animated.View
              entering={FadeInUp.delay(500).duration(500).springify()}
              style={[styles.deliverySection, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}
            >
              <View style={styles.deliveryTitleRow}>
                <View style={[styles.deliveryTitleIcon, { backgroundColor: `${GOLD}15` }]}>
                  <Feather name="gift" size={18} color={GOLD} />
                </View>
                <ThemedText type="h4">تسليم المبلغ</ThemedText>
              </View>
              <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: Spacing.md }}>
                تأكيد تسليم مبلغ الجمعية للمستلمين هذا الشهر
              </ThemedText>
              {currentRecipients.map((r, idx) => {
                const delivered = isPayoutDelivered(r.member.id);
                const loading = deliveryLoading === r.member.id;
                return (
                  <View
                    key={`${r.member.id}-${idx}`}
                    style={[
                      styles.deliveryCard,
                      {
                        backgroundColor: delivered ? `${theme.success}08` : theme.backgroundSecondary,
                        borderColor: delivered ? `${theme.success}30` : theme.border,
                      },
                    ]}
                  >
                    <View style={styles.deliveryMemberRow}>
                      {r.member.profileImage ? (
                        <Image source={{ uri: r.member.profileImage }} style={styles.deliveryAvatarImage} />
                      ) : (
                        <View style={[styles.deliveryAvatar, { backgroundColor: delivered ? `${theme.success}15` : `${theme.primary}15` }]}>
                          <ThemedText type="body" style={{ color: delivered ? theme.success : theme.primary, fontWeight: "700" }}>
                            {r.member.name.charAt(0)}
                          </ThemedText>
                        </View>
                      )}
                      <View style={styles.deliveryMemberInfo}>
                        <ThemedText type="body" style={{ fontWeight: "600" }}>
                          {r.member.name}
                        </ThemedText>
                        <ThemedText type="small" style={{ color: GOLD, fontWeight: "500" }}>
                          {totalAmount.toLocaleString("ar-SA")} ر.س
                        </ThemedText>
                      </View>
                    </View>
                    {delivered ? (
                      <View style={[styles.deliveredBadge, { backgroundColor: `${theme.success}15` }]}>
                        <Feather name="check-circle" size={16} color={theme.success} />
                        <ThemedText type="small" style={{ color: theme.success, fontWeight: "700", marginStart: 6 }}>
                          تم التسليم
                        </ThemedText>
                      </View>
                    ) : (
                      <Pressable
                        testID={`button-deliver-${r.member.id}`}
                        onPress={() => handleMarkDelivered(r.member.id)}
                        disabled={loading}
                        style={({ pressed }) => [
                          styles.deliverButton,
                          {
                            opacity: pressed ? 0.85 : 1,
                            transform: [{ scale: pressed ? 0.97 : 1 }],
                          },
                        ]}
                      >
                        <LinearGradient
                          colors={[theme.success, "#16A34A"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.deliverButtonGradient}
                        >
                          {loading ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <>
                              <Feather name="check" size={16} color="#fff" />
                              <ThemedText type="small" style={{ color: "#fff", fontWeight: "700", marginStart: 6 }}>
                                تم تسليم المبلغ
                              </ThemedText>
                            </>
                          )}
                        </LinearGradient>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </Animated.View>
          ) : null}

          <Animated.View
            entering={FadeInDown.delay(600).duration(500).springify()}
            style={[styles.scheduleSection, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}
          >
            <View style={styles.scheduleTitleRow}>
              <View style={[styles.scheduleTitleIcon, { backgroundColor: `${theme.primary}12` }]}>
                <Feather name="calendar" size={18} color={theme.primary} />
              </View>
              <ThemedText type="h4">
                جدول الاستلام
              </ThemedText>
            </View>
            {members.length === 0 ? (
              <View style={styles.noMembers}>
                <Feather name="users" size={32} color={theme.textMuted} />
                <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.sm }}>
                  لا يوجد أعضاء بعد
                </ThemedText>
                {isAdmin ? (
                  <Button
                    onPress={() => navigation.navigate("MembersTab")}
                    style={styles.addMembersBtn}
                  >
                    إضافة أعضاء
                  </Button>
                ) : null}
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scheduleScroll}
              >
                {Array.from({ length: Math.min(5, activeJam3eya.totalMonths) }, (_, i) => {
                  const monthNum = Math.max(1, currentMonth - 1) + i;
                  if (monthNum > activeJam3eya.totalMonths) return null;
                  const recipients = getMonthRecipients(monthNum);
                  const recipientNames = recipients.length > 1
                    ? recipients.map((r) => r.member.name).join(" + ")
                    : recipients.length === 1
                    ? recipients[0].member.name
                    : "—";
                  return (
                    <ScheduleCell
                      key={monthNum}
                      monthNumber={monthNum}
                      memberName={recipientNames}
                      status={getScheduleStatus(monthNum)}
                      amount={totalAmount}
                      dateLabel={formatMonthDate(activeJam3eya.startDate, monthNum)}
                      index={i}
                    />
                  );
                })}
              </ScrollView>
            )}
          </Animated.View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  welcomeSection: {
    marginBottom: Spacing["2xl"],
  },
  welcomeText: {
    marginBottom: Spacing.md,
  },
  jam3eyaSelector: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  jam3eyaSelectorContent: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    flex: 1,
  },
  jam3eyaIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  jam3eyaInfo: {
    marginHorizontal: Spacing.md,
    flex: 1,
  },
  jam3eyaActions: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  statsGrid: {
    gap: Spacing.md,
  },
  statItem: {
    borderRadius: BorderRadius.md,
  },
  deliverySection: {
    marginTop: Spacing["2xl"],
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  deliveryTitleRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  deliveryTitleIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  deliveryCard: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  deliveryMemberRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  deliveryAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  deliveryAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  deliveryMemberInfo: {
    flex: 1,
  },
  deliveredBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  deliverButton: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  deliverButtonGradient: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  scheduleSection: {
    marginTop: Spacing["2xl"],
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  scheduleTitleRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  scheduleTitleIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  scheduleScroll: {
    paddingEnd: Spacing.lg,
  },
  noMembers: {
    alignItems: "center",
    paddingVertical: Spacing["2xl"],
  },
  addMembersBtn: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing["2xl"],
  },
});
