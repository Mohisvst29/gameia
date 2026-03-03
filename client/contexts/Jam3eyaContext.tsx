import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

export interface Jam3eya {
  id: string;
  title: string;
  monthlyAmount: number;
  totalMonths: number;
  startDate: string;
  createdAt: string;
}

export interface Member {
  id: string;
  jam3eyaId: string;
  name: string;
  phone: string;
  payoutOrder: number;
  payoutOrders: number[];
  shares: number;
  profileImage: string | null;
  status: "active" | "inactive";
  joinDate: string;
}

export interface Payment {
  id: string;
  jam3eyaId: string;
  memberId: string;
  monthNumber: number;
  paid: boolean;
  paidAt: string | null;
}

export interface Payout {
  id: string;
  jam3eyaId: string;
  memberId: string;
  monthNumber: number;
  received: boolean;
  receivedAt: string | null;
}

export function getMonthDate(startDate: string, monthNumber: number): Date {
  const parts = startDate.split("-");
  const year = parseInt(parts[0]);
  const month = parseInt(parts[1]) - 1;
  const day = parseInt(parts[2]);
  const start = new Date(year, month, day);
  const date = new Date(start);
  date.setMonth(date.getMonth() + monthNumber - 1);
  return date;
}

export function formatMonthDate(startDate: string, monthNumber: number): string {
  const date = getMonthDate(startDate, monthNumber);
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

export function formatMonthDateArabic(startDate: string, monthNumber: number): string {
  const date = getMonthDate(startDate, monthNumber);
  return `${date.getDate()} ${MONTHS_AR[date.getMonth()]} ${date.getFullYear()}`;
}

interface MonthRecipient {
  member: Member;
  shareIndex: number;
  totalMemberShares: number;
}

interface Jam3eyaContextType {
  jam3eyas: Jam3eya[];
  activeJam3eya: Jam3eya | null;
  jam3eya: Jam3eya | null;
  members: Member[];
  payments: Payment[];
  payouts: Payout[];
  isLoading: boolean;
  sharesColumnExists: boolean;
  setActiveJam3eya: (id: string) => Promise<void>;
  createJam3eya: (data: Omit<Jam3eya, "id" | "createdAt">) => Promise<string>;
  updateJam3eya: (id: string, data: Partial<Jam3eya>) => Promise<void>;
  deleteJam3eya: (id: string) => Promise<void>;
  addMember: (data: Omit<Member, "id" | "jam3eyaId" | "joinDate">) => Promise<void>;
  updateMember: (id: string, data: Partial<Member>) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;
  togglePayment: (memberId: string, monthNumber: number) => Promise<void>;
  markPayoutReceived: (memberId: string, monthNumber: number) => Promise<void>;
  getCurrentMonth: () => number;
  getMonthRecipient: (monthNumber: number) => Member | undefined;
  getMonthRecipients: (monthNumber: number) => MonthRecipient[];
  getTotalMonthlyAmount: () => number;
  getMemberMonthlyAmount: (member: Member) => number;
  refreshData: () => Promise<void>;
}

const Jam3eyaContext = createContext<Jam3eyaContextType | undefined>(undefined);

const STORAGE_KEYS = {
  ACTIVE_JAM3EYA: "@ella_jam3eya_active",
  SHARES_COLUMN_EXISTS: "@ella_shares_column_exists",
};

const mapJam3eyaFromDb = (row: any): Jam3eya => ({
  id: row.id,
  title: row.title,
  monthlyAmount: Number(row.monthly_amount),
  totalMonths: row.total_months,
  startDate: row.start_date,
  createdAt: row.created_at,
});

const mapMemberFromDb = (row: any): Member => ({
  id: row.id,
  jam3eyaId: row.jam3eya_id,
  name: row.name,
  phone: row.phone,
  payoutOrder: row.payout_order,
  payoutOrders: [row.payout_order],
  shares: row.shares != null ? Number(row.shares) : 1,
  profileImage: row.profile_image || null,
  status: row.status,
  joinDate: row.join_date,
});

const mapPaymentFromDb = (row: any): Payment => ({
  id: row.id,
  jam3eyaId: row.jam3eya_id,
  memberId: row.member_id,
  monthNumber: row.month_number,
  paid: row.paid,
  paidAt: row.paid_at,
});

const mapPayoutFromDb = (row: any): Payout => ({
  id: row.id,
  jam3eyaId: row.jam3eya_id,
  memberId: row.member_id,
  monthNumber: row.month_number,
  received: row.received,
  receivedAt: row.received_at,
});

function enrichMembersWithPayouts(membersList: Member[], payoutsList: Payout[]): Member[] {
  return membersList.map((m) => {
    const memberPayouts = payoutsList
      .filter((p) => p.memberId === m.id)
      .map((p) => p.monthNumber)
      .sort((a, b) => a - b);
    return {
      ...m,
      payoutOrders: memberPayouts.length > 0 ? memberPayouts : [m.payoutOrder],
    };
  });
}

export function Jam3eyaProvider({ children }: { children: ReactNode }) {
  const [jam3eyas, setJam3eyas] = useState<Jam3eya[]>([]);
  const [activeJam3eyaId, setActiveJam3eyaId] = useState<string | null>(null);
  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [allPayments, setAllPayments] = useState<Payment[]>([]);
  const [allPayouts, setAllPayouts] = useState<Payout[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sharesColumnExists, setSharesColumnExists] = useState(false);

  const activeJam3eya = jam3eyas.find((j) => j.id === activeJam3eyaId) || null;
  const members = enrichMembersWithPayouts(
    allMembers.filter((m) => m.jam3eyaId === activeJam3eyaId),
    allPayouts.filter((p) => p.jam3eyaId === activeJam3eyaId)
  );
  const payments = allPayments.filter((p) => p.jam3eyaId === activeJam3eyaId);
  const payouts = allPayouts.filter((p) => p.jam3eyaId === activeJam3eyaId);

  useEffect(() => {
    loadData();
  }, []);

  const checkSharesColumn = async (): Promise<boolean> => {
    try {
      const cached = await AsyncStorage.getItem(STORAGE_KEYS.SHARES_COLUMN_EXISTS);
      if (cached === "true") return true;

      const { error } = await supabase
        .from("members")
        .select("shares")
        .limit(1);

      if (!error) {
        await AsyncStorage.setItem(STORAGE_KEYS.SHARES_COLUMN_EXISTS, "true");
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const loadDataFromAsyncStorage = async () => {
    try {
      const [jam3eyasData, activeId, membersData, paymentsData, payoutsData] = await Promise.all([
        AsyncStorage.getItem("@ella_jam3eya_list"),
        AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_JAM3EYA),
        AsyncStorage.getItem("@ella_jam3eya_members"),
        AsyncStorage.getItem("@ella_jam3eya_payments"),
        AsyncStorage.getItem("@ella_jam3eya_payouts"),
      ]);

      const parsedJam3eyas = jam3eyasData ? JSON.parse(jam3eyasData) : [];
      setJam3eyas(parsedJam3eyas);
      
      if (activeId && parsedJam3eyas.find((j: Jam3eya) => j.id === activeId)) {
        setActiveJam3eyaId(activeId);
      } else if (parsedJam3eyas.length > 0) {
        setActiveJam3eyaId(parsedJam3eyas[0].id);
        await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_JAM3EYA, parsedJam3eyas[0].id);
      }

      if (membersData) setAllMembers(JSON.parse(membersData));
      if (paymentsData) setAllPayments(JSON.parse(paymentsData));
      if (payoutsData) setAllPayouts(JSON.parse(payoutsData));
    } catch (error) {
      console.warn("Failed to load from AsyncStorage:", error);
    }
  };

  const loadData = async () => {
    try {
      if (!isSupabaseConfigured()) {
        await loadDataFromAsyncStorage();
        return;
      }

      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Connection timeout")), 5000)
      );

      const fetchPromise = Promise.all([
        supabase.from("jam3eyas").select("*").order("created_at", { ascending: false }),
        supabase.from("members").select("*"),
        supabase.from("payments").select("*"),
        supabase.from("payouts").select("*"),
      ]);

      const [jam3eyasRes, membersRes, paymentsRes, payoutsRes] = await Promise.race([
        fetchPromise,
        timeoutPromise,
      ]) as any;

      if (jam3eyasRes?.error || membersRes?.error || paymentsRes?.error || payoutsRes?.error) {
        console.warn("Supabase errors, falling back to AsyncStorage");
        await loadDataFromAsyncStorage();
        return;
      }

      const parsedJam3eyas: Jam3eya[] = (jam3eyasRes?.data || []).map(mapJam3eyaFromDb);
      setJam3eyas(parsedJam3eyas);

      const activeId = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_JAM3EYA);
      if (activeId && parsedJam3eyas.find((j: Jam3eya) => j.id === activeId)) {
        setActiveJam3eyaId(activeId);
      } else if (parsedJam3eyas.length > 0) {
        setActiveJam3eyaId(parsedJam3eyas[0].id);
        await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_JAM3EYA, parsedJam3eyas[0].id);
      }

      const mappedMembers = (membersRes?.data || []).map(mapMemberFromDb);
      setAllMembers(mappedMembers);
      setAllPayments((paymentsRes?.data || []).map(mapPaymentFromDb));
      setAllPayouts((payoutsRes?.data || []).map(mapPayoutFromDb));

      const colCheck = await checkSharesColumn();
      setSharesColumnExists(colCheck);
    } catch (error) {
      console.warn("Failed to load from Supabase, using AsyncStorage:", error);
      await loadDataFromAsyncStorage();
    } finally {
      setIsLoading(false);
    }
  };

  const refreshData = async () => {
    setIsLoading(true);
    await loadData();
  };

  const setActiveJam3eya = async (id: string) => {
    const exists = jam3eyas.find((j) => j.id === id);
    if (exists) {
      await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_JAM3EYA, id);
      setActiveJam3eyaId(id);
    }
  };

  const createJam3eya = async (data: Omit<Jam3eya, "id" | "createdAt">): Promise<string> => {
    const { data: newData, error } = await supabase
      .from("jam3eyas")
      .insert({
        title: data.title,
        monthly_amount: data.monthlyAmount,
        total_months: data.totalMonths,
        start_date: data.startDate,
      })
      .select()
      .single();

    if (error) throw error;

    const newJam3eya = mapJam3eyaFromDb(newData);
    setJam3eyas((prev) => [newJam3eya, ...prev]);
    await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_JAM3EYA, newJam3eya.id);
    setActiveJam3eyaId(newJam3eya.id);

    return newJam3eya.id;
  };

  const updateJam3eya = async (id: string, data: Partial<Jam3eya>) => {
    const updateData: any = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.monthlyAmount !== undefined) updateData.monthly_amount = data.monthlyAmount;
    if (data.totalMonths !== undefined) updateData.total_months = data.totalMonths;
    if (data.startDate !== undefined) updateData.start_date = data.startDate;

    const { error } = await supabase.from("jam3eyas").update(updateData).eq("id", id);
    if (error) throw error;

    setJam3eyas((prev) => prev.map((j) => (j.id === id ? { ...j, ...data } : j)));
  };

  const deleteJam3eya = async (id: string) => {
    const { error } = await supabase.from("jam3eyas").delete().eq("id", id);
    if (error) throw error;

    setJam3eyas((prev) => prev.filter((j) => j.id !== id));
    setAllMembers((prev) => prev.filter((m) => m.jam3eyaId !== id));
    setAllPayments((prev) => prev.filter((p) => p.jam3eyaId !== id));
    setAllPayouts((prev) => prev.filter((p) => p.jam3eyaId !== id));

    if (activeJam3eyaId === id) {
      const remaining = jam3eyas.filter((j) => j.id !== id);
      if (remaining.length > 0) {
        await setActiveJam3eya(remaining[0].id);
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_JAM3EYA);
        setActiveJam3eyaId(null);
      }
    }
  };

  const addMember = async (data: Omit<Member, "id" | "jam3eyaId" | "joinDate">) => {
    if (!activeJam3eya) return;

    const payoutOrdersList = data.payoutOrders && data.payoutOrders.length > 0
      ? data.payoutOrders
      : [data.payoutOrder];

    const insertData: any = {
      jam3eya_id: activeJam3eya.id,
      name: data.name,
      phone: data.phone,
      payout_order: payoutOrdersList[0],
      status: data.status,
    };

    if (data.profileImage) {
      insertData.profile_image = data.profileImage;
    }

    if (sharesColumnExists) {
      insertData.shares = data.shares ?? 1;
    }

    let newMember: Member;

    try {
      const { data: newData, error } = await supabase
        .from("members")
        .insert(insertData)
        .select()
        .single();

      if (error) {
        if (error.message?.includes("shares") || (error as any).code === "PGRST204") {
          delete insertData.shares;
          const { data: retryData, error: retryError } = await supabase
            .from("members")
            .insert(insertData)
            .select()
            .single();
          if (retryError) throw retryError;
          newMember = { ...mapMemberFromDb(retryData), shares: data.shares ?? 1 };
          setSharesColumnExists(false);
          await AsyncStorage.setItem(STORAGE_KEYS.SHARES_COLUMN_EXISTS, "false");
        } else {
          throw error;
        }
      } else {
        newMember = mapMemberFromDb(newData);
        newMember.shares = data.shares ?? 1;
      }
    } catch (e: any) {
      throw e;
    }

    newMember.payoutOrders = payoutOrdersList;
    setAllMembers((prev) => [...prev, newMember]);

    const newPayments: any[] = [];
    for (let i = 1; i <= activeJam3eya.totalMonths; i++) {
      newPayments.push({
        jam3eya_id: activeJam3eya.id,
        member_id: newMember.id,
        month_number: i,
        paid: false,
        paid_at: null,
      });
    }

    const { data: paymentsData, error: paymentsError } = await supabase
      .from("payments")
      .insert(newPayments)
      .select();

    if (paymentsError) throw paymentsError;
    setAllPayments((prev) => [...prev, ...(paymentsData || []).map(mapPaymentFromDb)]);

    const payoutInserts = payoutOrdersList.map((order) => ({
      jam3eya_id: activeJam3eya.id,
      member_id: newMember.id,
      month_number: order,
      received: false,
      received_at: null,
    }));

    const { data: payoutData, error: payoutError } = await supabase
      .from("payouts")
      .insert(payoutInserts)
      .select();

    if (payoutError) throw payoutError;
    setAllPayouts((prev) => [...prev, ...(payoutData || []).map(mapPayoutFromDb)]);
  };

  const updateMember = async (id: string, data: Partial<Member>) => {
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.shares !== undefined && sharesColumnExists) updateData.shares = data.shares;
    if (data.profileImage !== undefined) updateData.profile_image = data.profileImage;

    const newPayoutOrders = data.payoutOrders && data.payoutOrders.length > 0
      ? data.payoutOrders
      : data.payoutOrder !== undefined
        ? [data.payoutOrder]
        : null;

    if (newPayoutOrders) {
      updateData.payout_order = newPayoutOrders[0];
    }

    let { error } = await supabase.from("members").update(updateData).eq("id", id);

    if (error && (error.message?.includes("shares") || (error as any).code === "PGRST204")) {
      delete updateData.shares;
      const result = await supabase.from("members").update(updateData).eq("id", id);
      error = result.error;
      setSharesColumnExists(false);
      await AsyncStorage.setItem(STORAGE_KEYS.SHARES_COLUMN_EXISTS, "false");
    }

    if (error) throw error;

    setAllMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...data, payoutOrders: newPayoutOrders || m.payoutOrders } : m)));

    if (newPayoutOrders) {
      const { error: deleteError } = await supabase
        .from("payouts")
        .delete()
        .eq("member_id", id);

      if (deleteError) throw deleteError;

      const jam3eyaId = allMembers.find((m) => m.id === id)?.jam3eyaId;
      if (jam3eyaId) {
        const payoutInserts = newPayoutOrders.map((order) => ({
          jam3eya_id: jam3eyaId,
          member_id: id,
          month_number: order,
          received: false,
          received_at: null,
        }));

        const { data: payoutData, error: payoutError } = await supabase
          .from("payouts")
          .insert(payoutInserts)
          .select();

        if (payoutError) throw payoutError;

        setAllPayouts((prev) => [
          ...prev.filter((p) => p.memberId !== id),
          ...(payoutData || []).map(mapPayoutFromDb),
        ]);
      }
    }
  };

  const deleteMember = async (id: string) => {
    const { error } = await supabase.from("members").delete().eq("id", id);
    if (error) throw error;

    setAllMembers((prev) => prev.filter((m) => m.id !== id));
    setAllPayments((prev) => prev.filter((p) => p.memberId !== id));
    setAllPayouts((prev) => prev.filter((p) => p.memberId !== id));
  };

  const togglePayment = async (memberId: string, monthNumber: number) => {
    const payment = allPayments.find((p) => p.memberId === memberId && p.monthNumber === monthNumber);
    if (!payment) return;

    const newPaid = !payment.paid;
    const newPaidAt = newPaid ? new Date().toISOString() : null;

    const { error } = await supabase
      .from("payments")
      .update({ paid: newPaid, paid_at: newPaidAt })
      .eq("id", payment.id);

    if (error) throw error;

    setAllPayments((prev) =>
      prev.map((p) =>
        p.id === payment.id ? { ...p, paid: newPaid, paidAt: newPaidAt } : p
      )
    );
  };

  const markPayoutReceived = async (memberId: string, monthNumber: number) => {
    const payout = allPayouts.find((p) => p.memberId === memberId && p.monthNumber === monthNumber);
    if (!payout) return;

    const { error } = await supabase
      .from("payouts")
      .update({ received: true, received_at: new Date().toISOString() })
      .eq("id", payout.id);

    if (error) throw error;

    setAllPayouts((prev) =>
      prev.map((p) =>
        p.id === payout.id ? { ...p, received: true, receivedAt: new Date().toISOString() } : p
      )
    );
  };

  const getCurrentMonth = useCallback((): number => {
    if (!activeJam3eya) return 1;
    const start = new Date(activeJam3eya.startDate);
    const now = new Date();
    const diffMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()) + 1;
    return Math.max(1, Math.min(diffMonths, activeJam3eya.totalMonths));
  }, [activeJam3eya]);

  const getMonthRecipient = useCallback((monthNumber: number): Member | undefined => {
    const payout = payouts.find((p) => p.monthNumber === monthNumber);
    if (payout) {
      return members.find((m) => m.id === payout.memberId && m.status === "active");
    }
    return members.find((m) => m.payoutOrders.includes(monthNumber) && m.status === "active");
  }, [members, payouts]);

  const getMonthRecipients = useCallback((monthNumber: number): MonthRecipient[] => {
    const results: MonthRecipient[] = [];
    const monthPayouts = payouts.filter((p) => p.monthNumber === monthNumber);

    if (monthPayouts.length > 0) {
      for (const mp of monthPayouts) {
        const member = members.find((m) => m.id === mp.memberId && m.status === "active");
        if (member) {
          const memberPayoutOrders = member.payoutOrders || [member.payoutOrder];
          const shareIdx = memberPayoutOrders.indexOf(monthNumber);
          results.push({
            member,
            shareIndex: shareIdx >= 0 ? shareIdx : 0,
            totalMemberShares: memberPayoutOrders.length,
          });
        }
      }
    } else {
      const matchingMembers = members.filter(
        (m) => m.payoutOrders.includes(monthNumber) && m.status === "active"
      );
      for (const member of matchingMembers) {
        const memberPayoutOrders = member.payoutOrders || [member.payoutOrder];
        const shareIdx = memberPayoutOrders.indexOf(monthNumber);
        results.push({
          member,
          shareIndex: shareIdx >= 0 ? shareIdx : 0,
          totalMemberShares: memberPayoutOrders.length,
        });
      }
    }
    return results;
  }, [members, payouts]);

  const getMemberMonthlyAmount = useCallback((member: Member): number => {
    if (!activeJam3eya) return 0;
    return activeJam3eya.monthlyAmount * (member.shares || 1);
  }, [activeJam3eya]);

  const getTotalMonthlyAmount = useCallback((): number => {
    if (!activeJam3eya) return 0;
    return members
      .filter((m) => m.status === "active")
      .reduce((sum, m) => sum + activeJam3eya.monthlyAmount * (m.shares || 1), 0);
  }, [activeJam3eya, members]);

  return (
    <Jam3eyaContext.Provider
      value={{
        jam3eyas,
        activeJam3eya,
        jam3eya: activeJam3eya,
        members,
        payments,
        payouts,
        isLoading,
        sharesColumnExists,
        setActiveJam3eya,
        createJam3eya,
        updateJam3eya,
        deleteJam3eya,
        addMember,
        updateMember,
        deleteMember,
        togglePayment,
        markPayoutReceived,
        getCurrentMonth,
        getMonthRecipient,
        getMonthRecipients,
        getTotalMonthlyAmount,
        getMemberMonthlyAmount,
        refreshData,
      }}
    >
      {children}
    </Jam3eyaContext.Provider>
  );
}

export function useJam3eya() {
  const context = useContext(Jam3eyaContext);
  if (context === undefined) {
    throw new Error("useJam3eya must be used within a Jam3eyaProvider");
  }
  return context;
}
