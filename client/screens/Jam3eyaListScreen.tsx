import React, { useState } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  Pressable,
  I18nManager,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useJam3eya, Jam3eya } from "@/contexts/Jam3eyaContext";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

export default function Jam3eyaListScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    jam3eyas,
    activeJam3eya,
    setActiveJam3eya,
    deleteJam3eya,
    isLoading,
    refreshData,
  } = useJam3eya();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = user?.role === "admin";

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  const handleSelectJam3eya = async (jam3eya: Jam3eya) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await setActiveJam3eya(jam3eya.id);
    navigation.goBack();
  };

  const handleCreateJam3eya = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("Jam3eya", { mode: "create" });
  };

  const handleEditJam3eya = (jam3eya: Jam3eya) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("Jam3eya", { mode: "edit", jam3eyaId: jam3eya.id });
  };

  const handleDeleteJam3eya = async (jam3eya: Jam3eya) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await deleteJam3eya(jam3eya.id);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ar-SA", {
      year: "numeric",
      month: "long",
    });
  };

  const renderItem = ({ item }: { item: Jam3eya }) => {
    const isActive = item.id === activeJam3eya?.id;

    return (
      <Pressable
        onPress={() => handleSelectJam3eya(item)}
        style={[
          styles.card,
          { backgroundColor: theme.backgroundDefault },
          Shadows.card,
          isActive && { borderWidth: 2, borderColor: theme.primary },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <View style={[styles.iconContainer, { backgroundColor: `${theme.primary}20` }]}>
              <Feather name="users" size={20} color={theme.primary} />
            </View>
            <View style={styles.titleContent}>
              <ThemedText type="h4">{item.title}</ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                تبدأ: {formatDate(item.startDate)}
              </ThemedText>
            </View>
          </View>
          {isActive ? (
            <View style={[styles.activeBadge, { backgroundColor: `${theme.success}20` }]}>
              <Feather name="check" size={14} color={theme.success} />
              <ThemedText type="tiny" style={{ color: theme.success, marginStart: 4 }}>
                نشطة
              </ThemedText>
            </View>
          ) : null}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              المبلغ الشهري
            </ThemedText>
            <ThemedText type="body" style={{ fontWeight: "600" }}>
              {item.monthlyAmount.toLocaleString("ar-SA")} ر.س
            </ThemedText>
          </View>
          <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
          <View style={styles.statItem}>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              عدد الأشهر
            </ThemedText>
            <ThemedText type="body" style={{ fontWeight: "600" }}>
              {item.totalMonths} شهر
            </ThemedText>
          </View>
        </View>

        {isAdmin ? (
          <View style={styles.actions}>
            <Pressable
              onPress={() => handleEditJam3eya(item)}
              style={[styles.actionButton, { backgroundColor: `${theme.info}15` }]}
            >
              <Feather name="edit-2" size={16} color={theme.info} />
              <ThemedText type="small" style={{ color: theme.info, marginStart: 6 }}>
                تعديل
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => handleDeleteJam3eya(item)}
              style={[styles.actionButton, { backgroundColor: `${theme.error}15` }]}
            >
              <Feather name="trash-2" size={16} color={theme.error} />
              <ThemedText type="small" style={{ color: theme.error, marginStart: 6 }}>
                حذف
              </ThemedText>
            </Pressable>
          </View>
        ) : null}
      </Pressable>
    );
  };

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-jam3eya.png")}
      title="لا توجد جمعيات"
      description="اضغط على زر + لإنشاء جمعية جديدة"
      actionLabel={isAdmin ? "إنشاء جمعية" : undefined}
      onAction={isAdmin ? handleCreateJam3eya : undefined}
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <FlatList
        data={jam3eyas}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: insets.bottom + Spacing.xl + 80,
          },
          jam3eyas.length === 0 && styles.emptyList,
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      {isAdmin ? (
        <Pressable
          onPress={handleCreateJam3eya}
          style={[styles.fab, { backgroundColor: theme.primary }, Shadows.elevated]}
          testID="button-add-jam3eya"
        >
          <Feather name="plus" size={24} color="#fff" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  emptyList: {
    flexGrow: 1,
  },
  separator: {
    height: Spacing.md,
  },
  card: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
  },
  cardHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.lg,
  },
  titleRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    flex: 1,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  titleContent: {
    marginHorizontal: Spacing.md,
    flex: 1,
  },
  activeBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  statsRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  statItem: {
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 40,
    marginHorizontal: Spacing.lg,
  },
  actions: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    gap: Spacing.md,
  },
  actionButton: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  fab: {
    position: "absolute",
    bottom: 100,
    left: Spacing["2xl"],
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
});
