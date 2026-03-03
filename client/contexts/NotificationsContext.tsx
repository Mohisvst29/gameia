import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

import {
  requestNotificationPermission,
  isNotificationsEnabled,
  setNotificationsEnabled as setStoredNotificationsEnabled,
  sendImmediateNotification,
  schedulePayoutReminder,
  schedulePaymentReminder,
  cancelAllNotifications,
} from "@/services/notifications";
import { useJam3eya } from "@/contexts/Jam3eyaContext";

interface NotificationsContextType {
  isEnabled: boolean;
  hasPermission: boolean;
  toggleNotifications: () => Promise<void>;
  sendPayoutNotification: () => Promise<void>;
  sendPaymentReminder: () => Promise<void>;
  scheduleMonthlyReminders: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const { jam3eya, members, getCurrentMonth, getMonthRecipient } = useJam3eya();

  useEffect(() => {
    loadNotificationSettings();
  }, []);

  const loadNotificationSettings = async () => {
    const enabled = await isNotificationsEnabled();
    setIsEnabled(enabled);
    
    if (Platform.OS !== "web") {
      const permission = await requestNotificationPermission();
      setHasPermission(permission);
    }
  };

  const toggleNotifications = async () => {
    if (!isEnabled) {
      const permission = await requestNotificationPermission();
      setHasPermission(permission);
      
      if (permission) {
        await setStoredNotificationsEnabled(true);
        setIsEnabled(true);
        await scheduleMonthlyReminders();
      }
    } else {
      await setStoredNotificationsEnabled(false);
      await cancelAllNotifications();
      setIsEnabled(false);
    }
  };

  const sendPayoutNotification = useCallback(async () => {
    if (!jam3eya || !isEnabled) return;

    const currentMonth = getCurrentMonth();
    const recipient = getMonthRecipient(currentMonth);
    const totalAmount = jam3eya.monthlyAmount * members.length;

    if (recipient) {
      await sendImmediateNotification(
        "موعد استلام الجمعية",
        `${recipient.name} سيستلم مبلغ ${totalAmount.toLocaleString("ar-SA")} ر.س هذا الشهر (الشهر ${currentMonth})`,
        { type: "payout", monthNumber: currentMonth, recipientName: recipient.name }
      );
    }
  }, [jam3eya, members, isEnabled, getCurrentMonth, getMonthRecipient]);

  const sendPaymentReminder = useCallback(async () => {
    if (!jam3eya || !isEnabled) return;

    const currentMonth = getCurrentMonth();

    await sendImmediateNotification(
      "تذكير بالدفع",
      `حان موعد دفع قسط الجمعية (${jam3eya.monthlyAmount.toLocaleString("ar-SA")} ر.س) للشهر ${currentMonth}`,
      { type: "payment", monthNumber: currentMonth }
    );
  }, [jam3eya, isEnabled, getCurrentMonth]);

  const scheduleMonthlyReminders = useCallback(async () => {
    if (!jam3eya || !isEnabled || Platform.OS === "web") return;

    await cancelAllNotifications();

    const startDate = new Date(jam3eya.startDate);
    const now = new Date();
    const currentMonth = getCurrentMonth();
    const totalAmount = jam3eya.monthlyAmount * members.length;

    for (let month = currentMonth; month <= jam3eya.totalMonths; month++) {
      const monthDate = new Date(startDate);
      monthDate.setMonth(monthDate.getMonth() + month - 1);
      
      monthDate.setDate(1);
      monthDate.setHours(9, 0, 0, 0);

      if (monthDate > now) {
        const recipient = getMonthRecipient(month);
        if (recipient) {
          await schedulePayoutReminder(
            recipient.name,
            month,
            totalAmount,
            monthDate
          );
        }

        const paymentReminderDate = new Date(monthDate);
        paymentReminderDate.setDate(paymentReminderDate.getDate() - 3);
        
        if (paymentReminderDate > now) {
          await schedulePaymentReminder(
            month,
            jam3eya.monthlyAmount,
            paymentReminderDate
          );
        }
      }
    }
  }, [jam3eya, members, isEnabled, getCurrentMonth, getMonthRecipient]);

  return (
    <NotificationsContext.Provider
      value={{
        isEnabled,
        hasPermission,
        toggleNotifications,
        sendPayoutNotification,
        sendPaymentReminder,
        scheduleMonthlyReminders,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationsProvider");
  }
  return context;
}
