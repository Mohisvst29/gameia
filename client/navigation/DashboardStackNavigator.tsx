import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DashboardScreen from "@/screens/DashboardScreen";
import Jam3eyaScreen from "@/screens/Jam3eyaScreen";
import Jam3eyaListScreen from "@/screens/Jam3eyaListScreen";
import ReportsScreen from "@/screens/ReportsScreen";
import { HeaderTitle } from "@/components/HeaderTitle";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type DashboardStackParamList = {
  Dashboard: undefined;
  Jam3eya: { mode?: "create" | "edit"; jam3eyaId?: string } | undefined;
  Jam3eyaList: undefined;
  Reports: undefined;
};

const Stack = createNativeStackNavigator<DashboardStackParamList>();

export default function DashboardStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          headerTitle: () => <HeaderTitle title="جمعية إيلا" />,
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
    </Stack.Navigator>
  );
}
