import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet } from "react-native";

import MemberDashboardScreen from "@/screens/MemberDashboardScreen";
import ProfileScreen from "@/screens/ProfileScreen";
import { useTheme } from "@/hooks/useTheme";
import { Typography } from "@/constants/theme";

export type MemberTabParamList = {
  MemberDashboardTab: undefined;
  MemberProfileTab: undefined;
};

const Tab = createBottomTabNavigator<MemberTabParamList>();

export default function MemberTabNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="MemberDashboardTab"
      screenOptions={{
        tabBarActiveTintColor: theme.tabIconSelected,
        tabBarInactiveTintColor: theme.tabIconDefault,
        tabBarLabelStyle: {
          fontFamily: Typography.small.fontFamily,
          fontSize: 11,
          fontWeight: "600",
        },
        tabBarStyle: {
          position: Platform.OS === "web" ? "relative" : "absolute",
          backgroundColor: Platform.select({
            ios: "transparent",
            android: theme.backgroundRoot,
            web: theme.backgroundRoot,
            default: theme.backgroundRoot,
          }),
          borderTopWidth: 0,
          borderTopColor: "transparent",
          elevation: 0,
          height: Platform.OS === "web" ? 64 : undefined,
          paddingBottom: Platform.OS === "web" ? 8 : undefined,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarBackground: () =>
          Platform.OS === "ios" ? (
            <BlurView
              intensity={100}
              tint={isDark ? "dark" : "light"}
              style={StyleSheet.absoluteFill}
            />
          ) : null,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="MemberDashboardTab"
        component={MemberDashboardScreen}
        options={{
          title: "الرئيسية",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="MemberProfileTab"
        component={ProfileScreen}
        options={{
          title: "الحساب",
          tabBarIcon: ({ color, size }) => (
            <Feather name="user" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
