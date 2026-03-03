import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import PaymentsScreen from "@/screens/PaymentsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type PaymentsStackParamList = {
  Payments: undefined;
};

const Stack = createNativeStackNavigator<PaymentsStackParamList>();

export default function PaymentsStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{
          headerTitle: "المدفوعات",
        }}
      />
    </Stack.Navigator>
  );
}
