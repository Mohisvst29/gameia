import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const NOTIFICATIONS_ENABLED_KEY = "@ella_jam3eya_notifications_enabled";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
}

export async function isNotificationsEnabled(): Promise<boolean> {
  const stored = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
  return stored === "true";
}

export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(NOTIFICATIONS_ENABLED_KEY, enabled ? "true" : "false");
  
  if (!enabled) {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}

export async function schedulePayoutReminder(
  recipientName: string,
  monthNumber: number,
  totalAmount: number,
  scheduledDate: Date
): Promise<string | null> {
  if (Platform.OS === "web") {
    return null;
  }

  const enabled = await isNotificationsEnabled();
  if (!enabled) return null;

  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return null;

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: "موعد استلام الجمعية",
      body: `${recipientName} سيستلم مبلغ ${totalAmount.toLocaleString("ar-SA")} ر.س هذا الشهر (الشهر ${monthNumber})`,
      data: { type: "payout", monthNumber, recipientName },
      sound: true,
    },
    trigger: {
      date: scheduledDate,
      type: Notifications.SchedulableTriggerInputTypes.DATE,
    },
  });

  return identifier;
}

export async function schedulePaymentReminder(
  monthNumber: number,
  amount: number,
  scheduledDate: Date
): Promise<string | null> {
  if (Platform.OS === "web") {
    return null;
  }

  const enabled = await isNotificationsEnabled();
  if (!enabled) return null;

  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return null;

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: "تذكير بالدفع",
      body: `حان موعد دفع قسط الجمعية (${amount.toLocaleString("ar-SA")} ر.س) للشهر ${monthNumber}`,
      data: { type: "payment", monthNumber },
      sound: true,
    },
    trigger: {
      date: scheduledDate,
      type: Notifications.SchedulableTriggerInputTypes.DATE,
    },
  });

  return identifier;
}

export async function sendImmediateNotification(
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  const enabled = await isNotificationsEnabled();
  if (!enabled) return;

  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
    },
    trigger: null,
  });
}

export async function cancelAllNotifications(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
  if (Platform.OS === "web") {
    return [];
  }
  return Notifications.getAllScheduledNotificationsAsync();
}

export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationReceivedListener(callback);
}

export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(callback);
}
