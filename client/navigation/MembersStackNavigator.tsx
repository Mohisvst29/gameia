import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import MembersScreen from "@/screens/MembersScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type MembersStackParamList = {
  Members: undefined;
};

const Stack = createNativeStackNavigator<MembersStackParamList>();

export default function MembersStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Members"
        component={MembersScreen}
        options={{
          headerTitle: "الأعضاء",
        }}
      />
    </Stack.Navigator>
  );
}
