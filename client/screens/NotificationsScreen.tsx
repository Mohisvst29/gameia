import React from "react";
import { StyleSheet, View, Switch, Pressable, I18nManager, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useNotifications } from "@/contexts/NotificationsContext";
import { useJam3eya } from "@/contexts/Jam3eyaContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { isEnabled, hasPermission, toggleNotifications, sendPayoutNotification, sendPaymentReminder } = useNotifications();
  const { jam3eya, members, getCurrentMonth, getMonthRecipient } = useJam3eya();

  const currentMonth = getCurrentMonth();
  const recipient = getMonthRecipient(currentMonth);
  const totalAmount = jam3eya ? jam3eya.monthlyAmount * members.length : 0;

  const handleToggle = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await toggleNotifications();
  };

  const handleTestPayoutNotification = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendPayoutNotification();
  };

  const handleTestPaymentNotification = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendPaymentReminder();
  };

  const isWeb = Platform.OS === "web";

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.backgroundRoot,
          paddingTop: headerHeight + Spacing.xl,
        },
      ]}
    >
      <View style={styles.content}>
        {isWeb ? (
          <View style={[styles.card, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
            <View style={[styles.iconContainer, { backgroundColor: `${theme.warning}20` }]}>
              <Feather name="alert-triangle" size={32} color={theme.warning} />
            </View>
            <ThemedText type="h4" style={styles.cardTitle}>
              الإشعارات غير متاحة
            </ThemedText>
            <ThemedText type="body" style={[styles.cardDescription, { color: theme.textSecondary }]}>
              الإشعارات تعمل فقط على تطبيق Expo Go على الهاتف المحمول. قم بمسح رمز QR للتجربة على هاتفك.
            </ThemedText>
          </View>
        ) : (
          <>
            <View style={[styles.card, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <View style={[styles.iconContainer, { backgroundColor: `${theme.primary}20` }]}>
                    <Feather name="bell" size={24} color={theme.primary} />
                  </View>
                  <View style={styles.settingText}>
                    <ThemedText type="h4">تفعيل الإشعارات</ThemedText>
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      {isEnabled ? "الإشعارات مفعلة" : "الإشعارات متوقفة"}
                    </ThemedText>
                  </View>
                </View>
                <Switch
                  value={isEnabled}
                  onValueChange={handleToggle}
                  trackColor={{ false: theme.backgroundTertiary, true: `${theme.primary}50` }}
                  thumbColor={isEnabled ? theme.primary : theme.textMuted}
                />
              </View>

              {!hasPermission && !isEnabled ? (
                <View style={[styles.warningBox, { backgroundColor: `${theme.warning}15` }]}>
                  <Feather name="alert-circle" size={16} color={theme.warning} />
                  <ThemedText type="small" style={{ color: theme.warning, flex: 1, marginStart: Spacing.sm }}>
                    يجب السماح للتطبيق بإرسال الإشعارات
                  </ThemedText>
                </View>
              ) : null}
            </View>

            <View style={[styles.card, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
              <ThemedText type="h4" style={styles.sectionTitle}>
                أنواع الإشعارات
              </ThemedText>

              <View style={styles.notificationType}>
                <View style={[styles.typeIcon, { backgroundColor: `${theme.success}20` }]}>
                  <Feather name="dollar-sign" size={20} color={theme.success} />
                </View>
                <View style={styles.typeInfo}>
                  <ThemedText type="body" style={{ fontWeight: "600" }}>
                    تذكير الاستلام
                  </ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    إشعار بموعد استلام الجمعية ومن سيستلم
                  </ThemedText>
                </View>
              </View>

              <View style={styles.notificationType}>
                <View style={[styles.typeIcon, { backgroundColor: `${theme.warning}20` }]}>
                  <Feather name="credit-card" size={20} color={theme.warning} />
                </View>
                <View style={styles.typeInfo}>
                  <ThemedText type="body" style={{ fontWeight: "600" }}>
                    تذكير الدفع
                  </ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    تذكير قبل موعد الدفع بـ 3 أيام
                  </ThemedText>
                </View>
              </View>
            </View>

            {jam3eya && isEnabled ? (
              <View style={[styles.card, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
                <ThemedText type="h4" style={styles.sectionTitle}>
                  تجربة الإشعارات
                </ThemedText>

                <View style={styles.currentInfo}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    الشهر الحالي: {currentMonth}
                  </ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    المستلم: {recipient?.name || "—"}
                  </ThemedText>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    المبلغ: {totalAmount.toLocaleString("ar-SA")} ر.س
                  </ThemedText>
                </View>

                <Button onPress={handleTestPayoutNotification} style={styles.testButton}>
                  إرسال إشعار الاستلام
                </Button>

                <Button
                  onPress={handleTestPaymentNotification}
                  variant="secondary"
                  style={styles.testButton}
                >
                  إرسال تذكير الدفع
                </Button>
              </View>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  card: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  cardTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  cardDescription: {
    textAlign: "center",
  },
  settingRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  settingInfo: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    flex: 1,
  },
  settingText: {
    marginHorizontal: Spacing.md,
    flex: 1,
  },
  warningBox: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  notificationType: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  typeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  typeInfo: {
    flex: 1,
    marginHorizontal: Spacing.md,
  },
  currentInfo: {
    marginBottom: Spacing.lg,
    gap: Spacing.xs,
  },
  testButton: {
    marginBottom: Spacing.sm,
  },
});
