import React, { useState, useEffect } from "react";
import { StyleSheet, View, Image, Pressable, Dimensions, I18nManager } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { InputField } from "@/components/InputField";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";

const ADMIN_USERNAME = "ELLA";
const ADMIN_PASSWORD = "Ella12@#";
const { width } = Dimensions.get("window");

type LoginMode = "admin" | "member";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function LoginScreen() {
  const { theme, isDark } = useTheme();
  const { loginAdmin, loginMember } = useAuth();
  const insets = useSafeAreaInsets();
  const [loginMode, setLoginMode] = useState<LoginMode>("member");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const indicatorX = useSharedValue(0);
  const logoScale = useSharedValue(0.3);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSpring(1, { damping: 12, stiffness: 100 });
  }, []);

  useEffect(() => {
    const targetX = loginMode === "member" ? 0 : 1;
    indicatorX.value = withSpring(targetX, { damping: 18, stiffness: 200 });
  }, [loginMode]);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const isRTL = I18nManager.isRTL;

  const indicatorStyle = useAnimatedStyle(() => {
    const halfWidth = (width - Spacing["2xl"] * 2 - Spacing["2xl"] * 2 - Spacing.sm) / 2;
    const offset = indicatorX.value * (halfWidth + Spacing.sm);
    return {
      transform: [{ translateX: isRTL ? -offset : offset }],
      width: halfWidth,
    };
  });

  const handleAdminLogin = async () => {
    if (!username.trim()) {
      setError("الرجاء إدخال اسم المستخدم");
      return;
    }
    if (!password.trim()) {
      setError("الرجاء إدخال كلمة المرور");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      if (username.trim().toUpperCase() === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        await loginAdmin(username.trim());
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setError("اسم المستخدم أو كلمة المرور غير صحيحة");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (err) {
      setError("حدث خطأ أثناء تسجيل الدخول");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMemberLogin = async () => {
    const cleanPhone = phone.trim().replace(/\s/g, "");

    if (!cleanPhone) {
      setError("الرجاء إدخال رقم الجوال");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      if (!isSupabaseConfigured()) {
        setError("خطأ في الاتصال بقاعدة البيانات");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      const { data: member, error: dbError } = await supabase
        .from("members")
        .select("*")
        .eq("phone", cleanPhone)
        .limit(1)
        .single();

      if (dbError || !member) {
        setError("رقم الجوال غير مسجل في جمعية إيلا، الرجاء التواصل مع المسؤول");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      const { data: memberPayouts } = await supabase
        .from("payouts")
        .select("month_number")
        .eq("member_id", member.id)
        .order("month_number");

      const firstPayoutOrder = memberPayouts && memberPayouts.length > 0
        ? memberPayouts[0].month_number
        : member.payout_order;

      await loginMember({
        id: member.id,
        name: member.name,
        phone: member.phone,
        jam3eyaId: member.jam3eya_id,
        payoutOrder: firstPayoutOrder,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      console.error("Login error:", err);
      setError("حدث خطأ أثناء تسجيل الدخول");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = () => {
    if (loginMode === "admin") {
      handleAdminLogin();
    } else {
      handleMemberLogin();
    }
  };

  const switchMode = (mode: LoginMode) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoginMode(mode);
    setError("");
    setUsername("");
    setPassword("");
    setPhone("");
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing["2xl"] }]}>
      <LinearGradient
        colors={isDark
          ? ["rgba(34,197,94,0.08)", "rgba(59,130,246,0.05)", "transparent"]
          : ["rgba(34,197,94,0.06)", "rgba(59,130,246,0.03)", "transparent"]
        }
        style={styles.gradientBg}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <Animated.View style={[styles.header, logoAnimatedStyle]}>
        <View style={[styles.logoContainer, { backgroundColor: `${theme.primary}10` }]}>
          <Image
            source={require("../../assets/images/icon.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(500).springify()}>
        <ThemedText type="h1" style={styles.title}>
          جمعية إيلا
        </ThemedText>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(350).duration(500).springify()}>
        <ThemedText type="body" style={[styles.subtitle, { color: theme.textSecondary }]}>
          نظام إدارة الجمعيات الشهرية
        </ThemedText>
      </Animated.View>

      <Animated.View
        entering={FadeInUp.delay(500).duration(600).springify()}
        style={[styles.card, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}
      >
        <View style={[styles.modeSelector, { backgroundColor: theme.backgroundSecondary }]}>
          <Animated.View style={[styles.modeIndicator, { backgroundColor: theme.primary }, indicatorStyle]} />
          <Pressable style={styles.modeButton} onPress={() => switchMode("member")}>
            <ThemedText
              type="body"
              style={[styles.modeButtonText, { color: loginMode === "member" ? "#fff" : theme.textSecondary }]}
            >
              عضو
            </ThemedText>
          </Pressable>
          <Pressable style={styles.modeButton} onPress={() => switchMode("admin")}>
            <ThemedText
              type="body"
              style={[styles.modeButtonText, { color: loginMode === "admin" ? "#fff" : theme.textSecondary }]}
            >
              مسؤول
            </ThemedText>
          </Pressable>
        </View>

        <ThemedText type="h3" style={styles.cardTitle}>
          {loginMode === "admin" ? "دخول المسؤول" : "دخول العضو"}
        </ThemedText>

        {loginMode === "admin" ? (
          <>
            <InputField
              label="اسم المستخدم"
              placeholder="أدخل اسم المستخدم"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
            <InputField
              label="كلمة المرور"
              placeholder="أدخل كلمة المرور"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              error={error}
            />
          </>
        ) : (
          <InputField
            label="رقم الجوال"
            placeholder="05xxxxxxxx"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            error={error}
          />
        )}

        <AnimatedPressable
          onPress={handleLogin}
          disabled={isLoading}
          style={({ pressed }) => [
            styles.loginButton,
            { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={[theme.primary, "#1BA34E"]}
            style={styles.loginButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <ThemedText type="body" style={styles.loginButtonText}>
              {isLoading ? "جاري التحميل..." : "دخول"}
            </ThemedText>
          </LinearGradient>
        </AnimatedPressable>

        {loginMode === "member" ? (
          <ThemedText type="tiny" style={[styles.hint, { color: theme.textMuted }]}>
            يمكنك الدخول برقم الجوال المسجل في الجمعية
          </ThemedText>
        ) : null}
      </Animated.View>

      <Animated.View entering={FadeIn.delay(800).duration(500)}>
        <ThemedText type="tiny" style={[styles.footer, { color: theme.textMuted }]}>
          جميع الحقوق محفوظة © جمعية إيلا
        </ThemedText>
      </Animated.View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing["2xl"],
  },
  gradientBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 400,
  },
  header: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  logoContainer: {
    width: 110,
    height: 110,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logo: {
    width: 90,
    height: 90,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  subtitle: {
    textAlign: "center",
    marginBottom: Spacing["3xl"],
  },
  card: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius["2xl"],
    borderWidth: 1,
  },
  modeSelector: {
    flexDirection: "row",
    marginBottom: Spacing.xl,
    borderRadius: BorderRadius.md,
    padding: 4,
    position: "relative",
    overflow: "hidden",
  },
  modeIndicator: {
    position: "absolute",
    top: 4,
    [I18nManager.isRTL ? "right" : "left"]: 4,
    bottom: 4,
    borderRadius: BorderRadius.sm,
    zIndex: 0,
  },
  modeButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: "center",
    zIndex: 1,
  },
  modeButtonText: {
    fontWeight: "600",
  },
  cardTitle: {
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  loginButton: {
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  loginButtonGradient: {
    paddingVertical: Spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BorderRadius.md,
  },
  loginButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 17,
  },
  hint: {
    textAlign: "center",
    marginTop: Spacing.md,
  },
  footer: {
    textAlign: "center",
    marginTop: "auto",
    marginBottom: Spacing["2xl"],
  },
});
