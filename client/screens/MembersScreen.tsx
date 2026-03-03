import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  FlatList,
  RefreshControl,
  Modal,
  Pressable,
  I18nManager,
  ScrollView,
  Image,
  Platform,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";

import { ThemedText } from "@/components/ThemedText";
import { MemberCard } from "@/components/MemberCard";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/Button";
import { InputField } from "@/components/InputField";
import { CardSkeleton } from "@/components/LoadingSkeleton";
import { useTheme } from "@/hooks/useTheme";
import { useJam3eya, Member, formatMonthDate } from "@/contexts/Jam3eyaContext";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

const GOLD = "#D4A017";

const SHARES_OPTIONS = [
  { label: "نصف فرد", value: 0.5 },
  { label: "فرد كامل", value: 1 },
  { label: "فرد ونصف", value: 1.5 },
  { label: "فردين", value: 2 },
  { label: "فردين ونصف", value: 2.5 },
  { label: "ثلاثة أفراد", value: 3 },
];

export default function MembersScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const {
    jam3eya,
    members,
    isLoading,
    addMember,
    updateMember,
    deleteMember,
    refreshData,
    getMemberMonthlyAmount,
    getTotalMonthlyAmount,
  } = useJam3eya();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();

  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [shares, setShares] = useState(1);
  const [payoutOrders, setPayoutOrders] = useState<string[]>(["1"]);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  const isAdmin = user?.role === "admin";

  const numPayoutSlots = Math.ceil(shares);

  useEffect(() => {
    setPayoutOrders((prev) => {
      const newOrders = [...prev];
      while (newOrders.length < numPayoutSlots) {
        newOrders.push("");
      }
      return newOrders.slice(0, numPayoutSlots);
    });
  }, [numPayoutSlots]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  const openAddModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setEditingMember(null);
    setName("");
    setPhone("");
    setShares(1);
    setPayoutOrders([(members.length + 1).toString()]);
    setProfileImage(null);
    setFormError("");
    setModalVisible(true);
  };

  const openEditModal = (member: Member) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingMember(member);
    setName(member.name);
    setPhone(member.phone);
    setShares(member.shares || 1);
    const orders = member.payoutOrders && member.payoutOrders.length > 0
      ? member.payoutOrders.map(String)
      : [member.payoutOrder.toString()];
    setPayoutOrders(orders);
    setProfileImage(member.profileImage || null);
    setFormError("");
    setModalVisible(true);
  };

  const pickImage = async () => {
    const permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permResult.granted) {
      if (!permResult.canAskAgain && Platform.OS !== "web") {
        setFormError("يرجى السماح بالوصول إلى الصور من الإعدادات");
        try {
          await Linking.openSettings();
        } catch {}
      } else {
        setFormError("يرجى السماح بالوصول إلى الصور");
      }
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      const base64 = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setProfileImage(base64);
    }
  };

  const updatePayoutOrder = (index: number, value: string) => {
    setPayoutOrders((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setFormError("الرجاء إدخال اسم العضو");
      return;
    }
    if (!phone.trim()) {
      setFormError("الرجاء إدخال رقم الجوال");
      return;
    }

    const parsedOrders: number[] = [];
    for (let i = 0; i < numPayoutSlots; i++) {
      const val = parseInt(payoutOrders[i]);
      if (isNaN(val) || val < 1) {
        setFormError(`ترتيب الاستلام ${i + 1} غير صحيح`);
        return;
      }
      if (jam3eya && val > jam3eya.totalMonths) {
        setFormError(`ترتيب الاستلام ${val} أكبر من عدد الأشهر (${jam3eya.totalMonths})`);
        return;
      }
      if (parsedOrders.includes(val)) {
        setFormError(`ترتيب الاستلام ${val} مكرر`);
        return;
      }
      parsedOrders.push(val);
    }

    try {
      if (editingMember) {
        await updateMember(editingMember.id, {
          name: name.trim(),
          phone: phone.trim(),
          payoutOrder: parsedOrders[0],
          payoutOrders: parsedOrders,
          shares,
          profileImage,
        });
      } else {
        await addMember({
          name: name.trim(),
          phone: phone.trim(),
          payoutOrder: parsedOrders[0],
          payoutOrders: parsedOrders,
          shares,
          profileImage,
          status: "active",
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
    } catch (error) {
      setFormError("حدث خطأ أثناء الحفظ");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleDelete = async (member: Member) => {
    try {
      await deleteMember(member.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const sortedMembers = [...members].sort((a, b) => {
    const aFirst = a.payoutOrders && a.payoutOrders.length > 0 ? Math.min(...a.payoutOrders) : a.payoutOrder;
    const bFirst = b.payoutOrders && b.payoutOrders.length > 0 ? Math.min(...b.payoutOrders) : b.payoutOrder;
    return aFirst - bFirst;
  });

  const getSharesLabel = (value: number): string => {
    const option = SHARES_OPTIONS.find((o) => o.value === value);
    return option ? option.label : `${value} فرد`;
  };

  const monthlyAmountForShares = jam3eya ? jam3eya.monthlyAmount * shares : 0;

  const totalMembers = members.length;
  const totalShares = members.reduce((sum, m) => sum + (m.shares || 1), 0);
  const totalMonthlyCollection = getTotalMonthlyAmount();
  const totalJam3eyaAmount = jam3eya ? totalMonthlyCollection * jam3eya.totalMonths : 0;

  if (!jam3eya) {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundRoot, paddingTop: headerHeight }]}>
        <EmptyState
          image={require("../../assets/images/empty-jam3eya.png")}
          title="لا توجد جمعية"
          description="قم بإنشاء جمعية أولاً من الصفحة الرئيسية"
        />
      </View>
    );
  }

  const renderSummaryHeader = () => (
    <View style={styles.summarySection}>
      <View style={[styles.summaryCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <View style={styles.summaryHeader}>
          <View style={[styles.summaryIcon, { backgroundColor: `${theme.primary}15` }]}>
            <Feather name="users" size={20} color={theme.primary} />
          </View>
          <ThemedText type="h4">ملخص الأعضاء</ThemedText>
        </View>

        <View style={styles.summaryGrid}>
          <View style={[styles.summaryItem, { backgroundColor: `${theme.info}08` }]}>
            <Feather name="users" size={16} color={theme.info} />
            <ThemedText type="tiny" style={{ color: theme.textSecondary }}>عدد الأعضاء</ThemedText>
            <ThemedText type="h3" style={{ color: theme.info }}>{totalMembers}</ThemedText>
          </View>

          <View style={[styles.summaryItem, { backgroundColor: `${theme.primary}08` }]}>
            <Feather name="layers" size={16} color={theme.primary} />
            <ThemedText type="tiny" style={{ color: theme.textSecondary }}>إجمالي الأنصبة</ThemedText>
            <ThemedText type="h3" style={{ color: theme.primary }}>{totalShares}</ThemedText>
          </View>

          <View style={[styles.summaryItem, { backgroundColor: `${theme.success}08` }]}>
            <Feather name="credit-card" size={16} color={theme.success} />
            <ThemedText type="tiny" style={{ color: theme.textSecondary }}>القسط الشهري / فرد</ThemedText>
            <ThemedText type="h4" style={{ color: theme.success }}>
              {jam3eya.monthlyAmount.toLocaleString("ar-SA")} ر.س
            </ThemedText>
          </View>

          <View style={[styles.summaryItem, { backgroundColor: `${theme.warning}08` }]}>
            <Feather name="calendar" size={16} color={theme.warning} />
            <ThemedText type="tiny" style={{ color: theme.textSecondary }}>عدد الأشهر</ThemedText>
            <ThemedText type="h3" style={{ color: theme.warning }}>{jam3eya.totalMonths}</ThemedText>
          </View>
        </View>

        <View style={[styles.totalAmountRow, { backgroundColor: `${GOLD}12`, borderColor: `${GOLD}30` }]}>
          <View style={styles.totalAmountContent}>
            <View style={[styles.totalAmountIcon, { backgroundColor: `${GOLD}20` }]}>
              <Feather name="dollar-sign" size={18} color={GOLD} />
            </View>
            <View style={styles.totalAmountText}>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>مبلغ الجمعية الكامل</ThemedText>
              <ThemedText type="h2" style={{ color: GOLD }}>
                {totalJam3eyaAmount.toLocaleString("ar-SA")} ر.س
              </ThemedText>
            </View>
          </View>
          <View style={styles.totalAmountSubRow}>
            <View style={styles.totalAmountSubItem}>
              <ThemedText type="tiny" style={{ color: theme.textMuted }}>التحصيل الشهري</ThemedText>
              <ThemedText type="small" style={{ color: theme.text, fontWeight: "600" }}>
                {totalMonthlyCollection.toLocaleString("ar-SA")} ر.س
              </ThemedText>
            </View>
            <View style={[styles.totalAmountDivider, { backgroundColor: `${GOLD}30` }]} />
            <View style={styles.totalAmountSubItem}>
              <ThemedText type="tiny" style={{ color: theme.textMuted }}>الاستلام / شهر</ThemedText>
              <ThemedText type="small" style={{ color: theme.text, fontWeight: "600" }}>
                {totalMonthlyCollection.toLocaleString("ar-SA")} ر.س
              </ThemedText>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: Member }) => (
    <MemberCard
      member={item}
      payoutMonth={item.payoutOrder}
      monthlyAmount={getMemberMonthlyAmount(item)}
      isAdmin={isAdmin}
      onEdit={() => openEditModal(item)}
      onDelete={() => handleDelete(item)}
      startDate={jam3eya.startDate}
      totalMonths={jam3eya.totalMonths}
      memberIndex={sortedMembers.indexOf(item) + 1}
    />
  );

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-members.png")}
      title="لا يوجد أعضاء"
      description="اضغط على زر + لإضافة أعضاء للجمعية"
      actionLabel={isAdmin ? "إضافة عضو" : undefined}
      onAction={isAdmin ? openAddModal : undefined}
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
        data={isLoading ? [] : sortedMembers}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={members.length > 0 ? renderSummaryHeader : null}
        ListEmptyComponent={isLoading ? renderLoading : renderEmpty}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl + 80,
          },
          members.length === 0 && !isLoading && styles.emptyList,
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      {isAdmin ? (
        <Pressable
          onPress={openAddModal}
          style={[styles.fab, { backgroundColor: theme.primary }, Shadows.elevated]}
          testID="button-add-member"
        >
          <Feather name="plus" size={24} color="#fff" />
        </Pressable>
      ) : null}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <ThemedText type="h3">
                  {editingMember ? "تعديل العضو" : "إضافة عضو جديد"}
                </ThemedText>
                <Pressable onPress={() => setModalVisible(false)}>
                  <Feather name="x" size={24} color={theme.text} />
                </Pressable>
              </View>

              <Pressable onPress={pickImage} style={styles.imagePickerContainer}>
                {profileImage ? (
                  <Image source={{ uri: profileImage }} style={styles.profileImagePreview} />
                ) : (
                  <View style={[styles.profileImagePlaceholder, { backgroundColor: `${theme.primary}10`, borderColor: `${theme.primary}30` }]}>
                    <Feather name="camera" size={28} color={theme.primary} />
                  </View>
                )}
                <View style={styles.imagePickerTextContainer}>
                  <ThemedText type="body" style={{ fontWeight: "600" }}>
                    {profileImage ? "تغيير الصورة" : "إضافة صورة"}
                  </ThemedText>
                  <ThemedText type="tiny" style={{ color: theme.textMuted }}>
                    اضغط لاختيار صورة من المعرض
                  </ThemedText>
                </View>
                {profileImage ? (
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      setProfileImage(null);
                    }}
                    style={[styles.removeImageBtn, { backgroundColor: `${theme.error}10` }]}
                  >
                    <Feather name="x" size={16} color={theme.error} />
                  </Pressable>
                ) : null}
              </Pressable>

              <InputField
                label="اسم العضو"
                placeholder="أدخل اسم العضو"
                value={name}
                onChangeText={setName}
              />
              <InputField
                label="رقم الجوال"
                placeholder="05xxxxxxxx"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />

              <View style={styles.sharesSection}>
                <ThemedText type="small" style={[styles.sharesLabel, { color: theme.textSecondary }]}>
                  عدد الأنصبة
                </ThemedText>
                <View style={styles.sharesGrid}>
                  {SHARES_OPTIONS.map((option) => {
                    const isSelected = shares === option.value;
                    const optionAmount = jam3eya ? jam3eya.monthlyAmount * option.value : 0;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setShares(option.value);
                        }}
                        style={[
                          styles.sharesOption,
                          {
                            backgroundColor: isSelected ? theme.primary : theme.backgroundSecondary,
                            borderColor: isSelected ? theme.primary : theme.border,
                          },
                        ]}
                      >
                        <ThemedText
                          type="small"
                          style={{ color: isSelected ? "#fff" : theme.text, fontWeight: "600" }}
                        >
                          {option.label}
                        </ThemedText>
                        <ThemedText
                          type="tiny"
                          style={{ color: isSelected ? "rgba(255,255,255,0.8)" : theme.textMuted }}
                        >
                          {optionAmount > 0 ? `${optionAmount.toLocaleString("ar-SA")} ر.س` : `${(2000 * option.value).toLocaleString("ar-SA")} ر.س`}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>

                {monthlyAmountForShares > 0 ? (
                  <View style={[styles.sharesPreview, { backgroundColor: `${theme.primary}10` }]}>
                    <Feather name="info" size={14} color={theme.primary} />
                    <ThemedText type="small" style={{ color: theme.primary, flex: 1, marginStart: Spacing.xs }}>
                      القسط الشهري: {monthlyAmountForShares.toLocaleString("ar-SA")} ر.س ({getSharesLabel(shares)})
                    </ThemedText>
                  </View>
                ) : null}
              </View>

              <View style={styles.payoutOrdersSection}>
                <ThemedText type="small" style={[styles.sharesLabel, { color: theme.textSecondary }]}>
                  {numPayoutSlots > 1 ? `ترتيب الاستلام (${numPayoutSlots} أشهر)` : "ترتيب الاستلام (رقم الشهر)"}
                </ThemedText>
                {Array.from({ length: numPayoutSlots }, (_, i) => (
                  <View key={i} style={styles.payoutOrderRow}>
                    {numPayoutSlots > 1 ? (
                      <View style={[styles.payoutOrderLabel, { backgroundColor: `${GOLD}20` }]}>
                        <ThemedText type="tiny" style={{ color: GOLD, fontWeight: "700" }}>
                          {i + 1}
                        </ThemedText>
                      </View>
                    ) : null}
                    <View style={styles.payoutOrderInput}>
                      <InputField
                        label={numPayoutSlots > 1 ? `الفرد ${i + 1} - شهر الاستلام` : "رقم الشهر"}
                        placeholder={`من 1 إلى ${jam3eya.totalMonths}`}
                        value={payoutOrders[i] || ""}
                        onChangeText={(val) => updatePayoutOrder(i, val)}
                        keyboardType="number-pad"
                      />
                    </View>
                    {payoutOrders[i] ? (
                      <View style={[styles.payoutDateBadge, { backgroundColor: `${GOLD}10` }]}>
                        <Feather name="calendar" size={12} color={GOLD} />
                        <ThemedText type="tiny" style={{ color: GOLD, marginStart: 4 }}>
                          {formatMonthDate(jam3eya.startDate, parseInt(payoutOrders[i]) || 1)}
                        </ThemedText>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>

              {formError ? (
                <View style={[styles.errorContainer, { backgroundColor: `${theme.error}10` }]}>
                  <Feather name="alert-circle" size={14} color={theme.error} />
                  <ThemedText type="small" style={{ color: theme.error, marginStart: Spacing.xs }}>
                    {formError}
                  </ThemedText>
                </View>
              ) : null}

              <View style={styles.modalActions}>
                <Button onPress={handleSave} style={styles.saveButton}>
                  {editingMember ? "تحديث" : "إضافة"}
                </Button>
                <Pressable
                  onPress={() => setModalVisible(false)}
                  style={[styles.cancelButton, { backgroundColor: theme.backgroundSecondary }]}
                >
                  <ThemedText type="body" style={{ color: theme.text }}>
                    إلغاء
                  </ThemedText>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  loadingContainer: {
    gap: Spacing.md,
  },
  skeletonCard: {
    borderRadius: BorderRadius.md,
  },
  summarySection: {
    marginBottom: Spacing.xl,
  },
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  summaryHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryGrid: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  summaryItem: {
    flex: 1,
    minWidth: "45%",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    gap: 4,
  },
  totalAmountRow: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  totalAmountContent: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  totalAmountIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  totalAmountText: {
    flex: 1,
    alignItems: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  totalAmountSubRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  totalAmountSubItem: {
    alignItems: "center",
    gap: 2,
    flex: 1,
  },
  totalAmountDivider: {
    width: 1,
    height: 30,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    padding: Spacing["2xl"],
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  imagePickerContainer: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
    paddingVertical: Spacing.sm,
  },
  profileImagePreview: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  profileImagePlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  imagePickerTextContainer: {
    flex: 1,
    gap: 2,
  },
  removeImageBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  sharesSection: {
    marginBottom: Spacing.lg,
  },
  sharesLabel: {
    marginBottom: Spacing.sm,
    fontWeight: "600",
  },
  sharesGrid: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  sharesOption: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    alignItems: "center",
    minWidth: "30%",
    flex: 1,
  },
  sharesPreview: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  payoutOrdersSection: {
    marginBottom: Spacing.md,
  },
  payoutOrderRow: {
    marginBottom: Spacing.sm,
  },
  payoutOrderLabel: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
    alignSelf: I18nManager.isRTL ? "flex-end" : "flex-start",
  },
  payoutOrderInput: {
    flex: 1,
  },
  payoutDateBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    alignSelf: I18nManager.isRTL ? "flex-end" : "flex-start",
    marginTop: 2,
  },
  errorContainer: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
  },
  modalActions: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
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
});
