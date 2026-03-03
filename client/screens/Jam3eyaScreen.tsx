import React, { useState, useEffect } from "react";
import { StyleSheet, View, Pressable, I18nManager, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { InputField } from "@/components/InputField";
import { EmptyState } from "@/components/EmptyState";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useJam3eya } from "@/contexts/Jam3eyaContext";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

type Jam3eyaRouteParams = {
  Jam3eya: {
    mode?: "create" | "edit";
    jam3eyaId?: string;
  };
};

export default function Jam3eyaScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { jam3eyas, activeJam3eya, createJam3eya, updateJam3eya, members } = useJam3eya();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Jam3eyaRouteParams, "Jam3eya">>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const mode = route.params?.mode || (activeJam3eya ? "edit" : "create");
  const editingJam3eyaId = route.params?.jam3eyaId || activeJam3eya?.id;
  const editingJam3eya = editingJam3eyaId ? jam3eyas.find((j) => j.id === editingJam3eyaId) : null;

  const [isEditing, setIsEditing] = useState(mode === "create" || !editingJam3eya);
  const [title, setTitle] = useState("");
  const [monthlyAmount, setMonthlyAmount] = useState("");
  const [totalMonths, setTotalMonths] = useState("");
  const [startDate, setStartDate] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (editingJam3eya && mode !== "create") {
      setTitle(editingJam3eya.title);
      setMonthlyAmount(editingJam3eya.monthlyAmount.toString());
      setTotalMonths(editingJam3eya.totalMonths.toString());
      const date = new Date(editingJam3eya.startDate);
      setStartDate(date.toISOString().split("T")[0]);
      setIsEditing(false);
    } else {
      setIsEditing(true);
      const today = new Date().toISOString().split("T")[0];
      setStartDate(today);
      setTitle("");
      setMonthlyAmount("");
      setTotalMonths("");
    }
  }, [editingJam3eya, mode]);

  const handleSave = async () => {
    if (!title.trim()) {
      setError("الرجاء إدخال اسم الجمعية");
      return;
    }
    if (!monthlyAmount.trim()) {
      setError("الرجاء إدخال المبلغ الشهري");
      return;
    }
    if (!totalMonths.trim()) {
      setError("الرجاء إدخال عدد الأشهر");
      return;
    }
    if (!startDate.trim()) {
      setError("الرجاء إدخال تاريخ البداية");
      return;
    }

    const amount = parseFloat(monthlyAmount);
    const months = parseInt(totalMonths);

    if (isNaN(amount) || amount <= 0) {
      setError("المبلغ الشهري غير صحيح");
      return;
    }

    if (isNaN(months) || months <= 0) {
      setError("عدد الأشهر غير صحيح");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      if (editingJam3eya && mode !== "create") {
        await updateJam3eya(editingJam3eya.id, {
          title: title.trim(),
          monthlyAmount: amount,
          totalMonths: months,
          startDate: new Date(startDate).toISOString(),
        });
      } else {
        await createJam3eya({
          title: title.trim(),
          monthlyAmount: amount,
          totalMonths: months,
          startDate: new Date(startDate).toISOString(),
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (err) {
      setError("حدث خطأ أثناء الحفظ");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ar-SA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (!editingJam3eya && mode !== "create" && !isAdmin) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot, paddingTop: headerHeight }]}>
        <EmptyState
          image={require("../../assets/images/empty-jam3eya.png")}
          title="لا توجد جمعية"
          description="انتظر حتى يقوم المسؤول بإنشاء جمعية"
        />
      </View>
    );
  }

  if (mode === "create" || !editingJam3eya || isEditing) {
    return (
      <KeyboardAwareScrollViewCompat
        style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <View style={[styles.formCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
          <ThemedText type="h3" style={styles.formTitle}>
            {mode === "create" ? "إنشاء جمعية جديدة" : "تعديل الجمعية"}
          </ThemedText>

          <InputField
            label="اسم الجمعية"
            placeholder="مثال: جمعية العائلة"
            value={title}
            onChangeText={setTitle}
          />

          <InputField
            label="المبلغ الشهري (ر.س)"
            placeholder="1000"
            value={monthlyAmount}
            onChangeText={setMonthlyAmount}
            keyboardType="numeric"
          />

          <InputField
            label="عدد الأشهر"
            placeholder="12"
            value={totalMonths}
            onChangeText={setTotalMonths}
            keyboardType="number-pad"
          />

          <InputField
            label="تاريخ البداية (YYYY-MM-DD)"
            placeholder="2024-01-01"
            value={startDate}
            onChangeText={setStartDate}
            error={error}
          />

          <View style={styles.formActions}>
            <Button onPress={handleSave} disabled={isLoading} style={styles.saveButton}>
              {isLoading ? "جاري الحفظ..." : "حفظ"}
            </Button>
            <Pressable
              onPress={() => navigation.goBack()}
              style={[styles.cancelButton, { backgroundColor: theme.backgroundSecondary }]}
            >
              <ThemedText type="body">إلغاء</ThemedText>
            </Pressable>
          </View>
        </View>
      </KeyboardAwareScrollViewCompat>
    );
  }

  const totalAmount = editingJam3eya.monthlyAmount * members.length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View style={[styles.infoCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <View style={styles.cardHeader}>
          <ThemedText type="h2">{editingJam3eya.title}</ThemedText>
          {isAdmin ? (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsEditing(true);
              }}
              style={[styles.editButton, { backgroundColor: `${theme.primary}15` }]}
            >
              <Feather name="edit-2" size={18} color={theme.primary} />
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Feather name="dollar-sign" size={20} color={theme.primary} />
            <View style={styles.infoContent}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                المبلغ الشهري
              </ThemedText>
              <ThemedText type="h4">
                {editingJam3eya.monthlyAmount.toLocaleString("ar-SA")} ر.س
              </ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Feather name="calendar" size={20} color={theme.primaryBlue} />
            <View style={styles.infoContent}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                مدة الجمعية
              </ThemedText>
              <ThemedText type="h4">{editingJam3eya.totalMonths} شهر</ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Feather name="play" size={20} color={theme.success} />
            <View style={styles.infoContent}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                تاريخ البداية
              </ThemedText>
              <ThemedText type="h4">{formatDate(editingJam3eya.startDate)}</ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Feather name="users" size={20} color={theme.warning} />
            <View style={styles.infoContent}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                عدد الأعضاء
              </ThemedText>
              <ThemedText type="h4">{members.length} عضو</ThemedText>
            </View>
          </View>
        </View>
      </View>

      <View style={[styles.summaryCard, { backgroundColor: theme.primary }]}>
        <Feather name="trending-up" size={32} color="#fff" style={styles.summaryIcon} />
        <ThemedText type="small" style={{ color: "rgba(255,255,255,0.8)" }}>
          إجمالي المبلغ الشهري
        </ThemedText>
        <ThemedText type="h1" style={{ color: "#fff" }}>
          {totalAmount.toLocaleString("ar-SA")} ر.س
        </ThemedText>
        <ThemedText type="small" style={{ color: "rgba(255,255,255,0.8)", marginTop: Spacing.xs }}>
          من {members.length} عضو × {editingJam3eya.monthlyAmount.toLocaleString("ar-SA")} ر.س
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  formCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
  },
  formTitle: {
    textAlign: "center",
    marginBottom: Spacing["2xl"],
  },
  formActions: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  saveButton: {
    flex: 1,
  },
  cancelButton: {
    flex: 1,
    height: Spacing.buttonHeight,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  cardHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: 1,
    marginVertical: Spacing.lg,
  },
  infoRow: {
    marginBottom: Spacing.lg,
  },
  infoItem: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  summaryCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    alignItems: "center",
  },
  summaryIcon: {
    marginBottom: Spacing.md,
  },
});
