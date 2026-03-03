import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import ProfileScreen from "@/screens/ProfileScreen";
import Jam3eyaScreen from "@/screens/Jam3eyaScreen";
import Jam3eyaListScreen from "@/screens/Jam3eyaListScreen";
import ReportsScreen from "@/screens/ReportsScreen";
import NotificationsScreen from "@/screens/NotificationsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type ProfileStackParamList = {
  Profile: undefined;
  Jam3eya: { mode?: "create" | "edit"; jam3eyaId?: string } | undefined;
  Jam3eyaList: undefined;
  Reports: undefined;
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          headerTitle: "الحساب",
        }}
      />
      <Stack.Screen
        name="Jam3eya"
        component={Jam3eyaScreen}
        options={{
          headerTitle: "إدارة الجمعية",
        }}
      />
      <Stack.Screen
        name="Jam3eyaList"
        component={Jam3eyaListScreen}
        options={{
          headerTitle: "الجمعيات",
        }}
      />
      <Stack.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          headerTitle: "التقارير",
        }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          headerTitle: "الإشعارات",
        }}
      />
    </Stack.Navigator>
  );
}
