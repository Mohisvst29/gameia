import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export type UserRole = "admin" | "member";

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  memberId?: string;
  jam3eyaId?: string;
  payoutOrder?: number;
  profileImage?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  loginAdmin: (username: string) => Promise<void>;
  loginMember: (memberData: { id: string; name: string; phone: string; jam3eyaId: string; payoutOrder: number }) => Promise<void>;
  switchMemberJam3eya: (jam3eyaId: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = "@ella_jam3eya_user";

function getUserKey(role: UserRole, id: string, phone?: string): string {
  if (role === "admin") return "admin";
  return phone || id;
}

async function loadProfileImageFromSupabase(userKey: string): Promise<string | undefined> {
  if (!isSupabaseConfigured()) return undefined;
  try {
    const { data } = await supabase
      .from("user_profiles")
      .select("profile_image")
      .eq("user_key", userKey)
      .maybeSingle();
    return data?.profile_image || undefined;
  } catch {
    return undefined;
  }
}

async function saveProfileImageToSupabase(userKey: string, profileImage: string | null, displayName?: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const { data: existing } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("user_key", userKey)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("user_profiles")
        .update({ profile_image: profileImage, updated_at: new Date().toISOString() })
        .eq("user_key", userKey);
    } else {
      await supabase
        .from("user_profiles")
        .insert({ user_key: userKey, profile_image: profileImage, display_name: displayName || null });
    }
  } catch (error) {
    console.error("Failed to save profile image to Supabase:", error);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const parsed: User = JSON.parse(stored);
        setUser(parsed);
        const userKey = getUserKey(parsed.role, parsed.id, parsed.phone);
        const savedImage = await loadProfileImageFromSupabase(userKey);
        if (savedImage && savedImage !== parsed.profileImage) {
          const updated = { ...parsed, profileImage: savedImage };
          await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
          setUser(updated);
        }
      }
    } catch (error) {
      console.error("Failed to load user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loginAdmin = async (username: string) => {
    const profileImage = await loadProfileImageFromSupabase("admin");
    const newUser: User = {
      id: Date.now().toString(),
      name: "المسؤول",
      phone: "",
      role: "admin",
      profileImage,
    };
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUser));
    setUser(newUser);
  };

  const loginMember = async (memberData: { id: string; name: string; phone: string; jam3eyaId: string; payoutOrder: number }) => {
    const userKey = memberData.phone || memberData.id;
    const profileImage = await loadProfileImageFromSupabase(userKey);
    const newUser: User = {
      id: memberData.id,
      name: memberData.name,
      phone: memberData.phone,
      role: "member",
      memberId: memberData.id,
      jam3eyaId: memberData.jam3eyaId,
      payoutOrder: memberData.payoutOrder,
      profileImage,
    };
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUser));
    setUser(newUser);
  };

  const switchMemberJam3eya = async (jam3eyaId: string) => {
    if (!user || user.role !== "member" || !user.phone) return;
    try {
      const { data: memberRecord } = await supabase
        .from("members")
        .select("*")
        .eq("phone", user.phone)
        .eq("jam3eya_id", jam3eyaId)
        .limit(1)
        .single();

      if (!memberRecord) return;

      const { data: memberPayouts } = await supabase
        .from("payouts")
        .select("month_number")
        .eq("member_id", memberRecord.id)
        .order("month_number");

      const firstPayoutOrder = memberPayouts && memberPayouts.length > 0
        ? memberPayouts[0].month_number
        : memberRecord.payout_order;

      const updatedUser: User = {
        ...user,
        id: memberRecord.id,
        name: memberRecord.name,
        memberId: memberRecord.id,
        jam3eyaId: jam3eyaId,
        payoutOrder: firstPayoutOrder,
      };
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (error) {
      console.error("Failed to switch jam3eya:", error);
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
  };

  const updateUser = async (updates: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);

      if ("profileImage" in updates) {
        const userKey = getUserKey(user.role, user.id, user.phone);
        await saveProfileImageToSupabase(userKey, updates.profileImage || null, user.name);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, loginAdmin, loginMember, switchMemberJam3eya, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
