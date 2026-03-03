import React, { useState } from "react";
import { StyleSheet, View, Pressable, I18nManager, ScrollView, Platform, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";

import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { InputField } from "@/components/InputField";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/contexts/NotificationsContext";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

export default function ProfileScreen() {
  const { theme, isDark, themeMode, setThemeMode } = useTheme();
  const { user, logout, updateUser } = useAuth();
  const { isEnabled: notificationsEnabled } = useNotifications();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return;

    setIsLoading(true);
    try {
      await updateUser({ name: name.trim(), phone: phone.trim() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await logout();
  };

  const pickImageWeb = () => {
    try {
      const input = (document as any).createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = async (event: any) => {
        const file = event?.target?.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
          const dataUri = e?.target?.result as string;
          if (dataUri) {
            await updateUser({ profileImage: dataUri });
          }
        };
        reader.readAsDataURL(file);
      };
      input.click();
    } catch (error) {
      console.error("Error opening file picker:", error);
    }
  };

  const pickImageNative = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const asset = result.assets[0];
        if (asset.base64) {
          const mimeType = asset.mimeType || "image/jpeg";
          const dataUri = `data:${mimeType};base64,${asset.base64}`;
          await updateUser({ profileImage: dataUri });
        } else {
          await updateUser({ profileImage: asset.uri });
        }
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      console.error("Error picking image:", error);
    }
  };

  const pickImage = () => {
    if (Platform.OS === "web") {
      pickImageWeb();
    } else {
      pickImageNative();
    }
  };

  const removeImage = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await updateUser({ profileImage: undefined });
  };

  const navigateToNotifications = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("Notifications");
  };

  const navigateToReports = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("Reports");
  };

  const navigateToJam3eya = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("Jam3eya");
  };

  const roleName = user?.role === "admin" ? "مسؤول" : "عضو";
  const roleColor = user?.role === "admin" ? theme.primary : theme.info;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View style={styles.avatarSection}>
        <Pressable onPress={pickImage} style={styles.avatarContainer}>
          {user?.profileImage ? (
            <Image source={{ uri: user.profileImage }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: `${theme.primary}20` }]}>
              <ThemedText type="h1" style={{ color: theme.primary }}>
                {user?.name.charAt(0) || "م"}
              </ThemedText>
            </View>
          )}
          <View style={[styles.cameraButton, { backgroundColor: theme.primary }]}>
            <Feather name="camera" size={14} color="#fff" />
          </View>
        </Pressable>
        {user?.profileImage ? (
          <Pressable onPress={removeImage} style={styles.removeImageButton}>
            <ThemedText type="tiny" style={{ color: theme.error }}>
              إزالة الصورة
            </ThemedText>
          </Pressable>
        ) : null}
        <ThemedText type="h2" style={styles.userName}>
          {user?.name}
        </ThemedText>
        <View style={[styles.roleBadge, { backgroundColor: `${roleColor}20` }]}>
          <Feather
            name={user?.role === "admin" ? "shield" : "user"}
            size={14}
            color={roleColor}
          />
          <ThemedText type="small" style={{ color: roleColor, marginStart: Spacing.xs }}>
            {roleName}
          </ThemedText>
        </View>
      </View>

      <View style={[styles.infoCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <View style={styles.cardHeader}>
          <ThemedText type="h4">معلومات الحساب</ThemedText>
          {!isEditing ? (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsEditing(true);
              }}
              style={[styles.editButton, { backgroundColor: `${theme.primary}15` }]}
            >
              <Feather name="edit-2" size={16} color={theme.primary} />
            </Pressable>
          ) : null}
        </View>

        {isEditing ? (
          <>
            <InputField
              label="الاسم"
              placeholder="أدخل اسمك"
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
            <View style={styles.editActions}>
              <Button onPress={handleSave} disabled={isLoading} style={styles.saveButton}>
                {isLoading ? "جاري الحفظ..." : "حفظ"}
              </Button>
              <Pressable
                onPress={() => {
                  setIsEditing(false);
                  setName(user?.name || "");
                  setPhone(user?.phone || "");
                }}
                style={[styles.cancelButton, { backgroundColor: theme.backgroundSecondary }]}
              >
                <ThemedText type="body">إلغاء</ThemedText>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Feather name="user" size={20} color={theme.textSecondary} />
                <View style={styles.infoContent}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    الاسم
                  </ThemedText>
                  <ThemedText type="body">{user?.name}</ThemedText>
                </View>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Feather name="phone" size={20} color={theme.textSecondary} />
                <View style={styles.infoContent}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    رقم الجوال
                  </ThemedText>
                  <ThemedText type="body">{user?.phone || "—"}</ThemedText>
                </View>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Feather name="shield" size={20} color={theme.textSecondary} />
                <View style={styles.infoContent}>
                  <ThemedText type="small" style={{ color: theme.textSecondary }}>
                    نوع الحساب
                  </ThemedText>
                  <ThemedText type="body">{roleName}</ThemedText>
                </View>
              </View>
            </View>
          </>
        )}
      </View>

      <View style={[styles.settingsCard, { backgroundColor: theme.backgroundDefault }, Shadows.card]}>
        <ThemedText type="h4" style={styles.settingsTitle}>
          الإعدادات
        </ThemedText>

        <Pressable style={styles.settingsRow} onPress={navigateToNotifications}>
          <View style={styles.settingsItem}>
            <View style={[styles.settingsIcon, { backgroundColor: `${theme.primary}15` }]}>
              <Feather name="bell" size={20} color={theme.primary} />
            </View>
            <View style={styles.settingsTextContainer}>
              <ThemedText type="body">الإشعارات</ThemedText>
              <ThemedText type="tiny" style={{ color: theme.textMuted }}>
                {notificationsEnabled ? "مفعلة" : "متوقفة"}
              </ThemedText>
            </View>
          </View>
          <Feather name={I18nManager.isRTL ? "chevron-left" : "chevron-right"} size={20} color={theme.textMuted} />
        </Pressable>

        {user?.role === "admin" ? (
          <Pressable style={styles.settingsRow} onPress={navigateToJam3eya}>
            <View style={styles.settingsItem}>
              <View style={[styles.settingsIcon, { backgroundColor: `${theme.success}15` }]}>
                <Feather name="settings" size={20} color={theme.success} />
              </View>
              <ThemedText type="body">إدارة الجمعية</ThemedText>
            </View>
            <Feather name={I18nManager.isRTL ? "chevron-left" : "chevron-right"} size={20} color={theme.textMuted} />
          </Pressable>
        ) : null}

        <Pressable style={styles.settingsRow} onPress={navigateToReports}>
          <View style={styles.settingsItem}>
            <View style={[styles.settingsIcon, { backgroundColor: `${theme.info}15` }]}>
              <Feather name="bar-chart-2" size={20} color={theme.info} />
            </View>
            <ThemedText type="body">التقارير</ThemedText>
          </View>
          <Feather name={I18nManager.isRTL ? "chevron-left" : "chevron-right"} size={20} color={theme.textMuted} />
        </Pressable>

        <View style={[styles.themeSection, { borderTopWidth: 1, borderTopColor: theme.border }]}>
          <View style={styles.themeLabelRow}>
            <View style={[styles.settingsIcon, { backgroundColor: isDark ? `${theme.warning}15` : `${theme.info}15` }]}>
              <Feather name={isDark ? "moon" : "sun"} size={20} color={isDark ? theme.warning : theme.info} />
            </View>
            <ThemedText type="body">المظهر</ThemedText>
          </View>
          <View style={styles.themeOptions}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setThemeMode("light");
              }}
              style={[
                styles.themeOption,
                { backgroundColor: themeMode === "light" ? theme.primary : theme.backgroundSecondary },
              ]}
            >
              <Feather name="sun" size={16} color={themeMode === "light" ? "#fff" : theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: themeMode === "light" ? "#fff" : theme.textSecondary, marginStart: 6 }}
              >
                فاتح
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setThemeMode("dark");
              }}
              style={[
                styles.themeOption,
                { backgroundColor: themeMode === "dark" ? theme.primary : theme.backgroundSecondary },
              ]}
            >
              <Feather name="moon" size={16} color={themeMode === "dark" ? "#fff" : theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: themeMode === "dark" ? "#fff" : theme.textSecondary, marginStart: 6 }}
              >
                داكن
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setThemeMode("system");
              }}
              style={[
                styles.themeOption,
                { backgroundColor: themeMode === "system" ? theme.primary : theme.backgroundSecondary },
              ]}
            >
              <Feather name="smartphone" size={16} color={themeMode === "system" ? "#fff" : theme.textSecondary} />
              <ThemedText
                type="small"
                style={{ color: themeMode === "system" ? "#fff" : theme.textSecondary, marginStart: 6 }}
              >
                تلقائي
              </ThemedText>
            </Pressable>
          </View>
        </View>

        <Pressable style={styles.settingsRow}>
          <View style={styles.settingsItem}>
            <View style={[styles.settingsIcon, { backgroundColor: `${theme.warning}15` }]}>
              <Feather name="help-circle" size={20} color={theme.warning} />
            </View>
            <ThemedText type="body">المساعدة</ThemedText>
          </View>
          <Feather name={I18nManager.isRTL ? "chevron-left" : "chevron-right"} size={20} color={theme.textMuted} />
        </Pressable>
      </View>

      <Pressable
        onPress={handleLogout}
        style={[styles.logoutButton, { backgroundColor: `${theme.error}15` }]}
      >
        <Feather name="log-out" size={20} color={theme.error} />
        <ThemedText type="body" style={{ color: theme.error, marginStart: Spacing.sm }}>
          تسجيل الخروج
        </ThemedText>
      </Pressable>

      <ThemedText type="tiny" style={[styles.version, { color: theme.textMuted }]}>
        جمعية إيلا - الإصدار 1.0.0
      </ThemedText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  avatarContainer: {
    position: "relative",
    marginBottom: Spacing.sm,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  cameraButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
  },
  removeImageButton: {
    marginBottom: Spacing.sm,
  },
  userName: {
    marginBottom: Spacing.sm,
  },
  roleBadge: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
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
    marginBottom: Spacing.lg,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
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
  editActions: {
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
  settingsCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  settingsTitle: {
    marginBottom: Spacing.lg,
  },
  settingsRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
  },
  settingsItem: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  settingsTextContainer: {
    gap: 2,
  },
  settingsIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButton: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  version: {
    textAlign: "center",
    marginBottom: Spacing["2xl"],
  },
  themeSection: {
    paddingTop: Spacing.lg,
    marginTop: Spacing.md,
  },
  themeLabelRow: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  themeOptions: {
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    gap: Spacing.sm,
  },
  themeOption: {
    flex: 1,
    flexDirection: I18nManager.isRTL ? "row-reverse" : "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
});
