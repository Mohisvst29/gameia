import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

const SUPABASE_URL = "https://pqibnnctnotkwkbyvyqp.supabase.co";

let supabaseAnonKey = "";

try {
  supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";
} catch (e) {
  console.warn("Could not read EXPO_PUBLIC_SUPABASE_ANON_KEY");
}

let supabaseClient: SupabaseClient | null = null;

try {
  if (supabaseAnonKey) {
    supabaseClient = createClient(SUPABASE_URL, supabaseAnonKey);
  }
} catch (e) {
  console.warn("Failed to create Supabase client:", e);
}

export const supabase = supabaseClient || createClient(SUPABASE_URL, "placeholder");

export const isSupabaseConfigured = (): boolean => {
  return !!supabaseAnonKey && supabaseAnonKey.length > 10;
};

export type Database = {
  public: {
    Tables: {
      jam3eyas: {
        Row: {
          id: string;
          title: string;
          monthly_amount: number;
          total_months: number;
          start_date: string;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["jam3eyas"]["Row"], "id" | "created_at">;
        Update: Partial<Database["public"]["Tables"]["jam3eyas"]["Insert"]>;
      };
      members: {
        Row: {
          id: string;
          jam3eya_id: string;
          name: string;
          phone: string;
          payout_order: number;
          shares: number;
          profile_image: string | null;
          status: "active" | "inactive";
          join_date: string;
        };
        Insert: Omit<Database["public"]["Tables"]["members"]["Row"], "id" | "join_date">;
        Update: Partial<Database["public"]["Tables"]["members"]["Insert"]>;
      };
      payments: {
        Row: {
          id: string;
          jam3eya_id: string;
          member_id: string;
          month_number: number;
          paid: boolean;
          paid_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["payments"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>;
      };
      payouts: {
        Row: {
          id: string;
          jam3eya_id: string;
          member_id: string;
          month_number: number;
          received: boolean;
          received_at: string | null;
        };
        Insert: Omit<Database["public"]["Tables"]["payouts"]["Row"], "id">;
        Update: Partial<Database["public"]["Tables"]["payouts"]["Insert"]>;
      };
      user_profiles: {
        Row: {
          id: string;
          user_key: string;
          profile_image: string | null;
          display_name: string | null;
          updated_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["user_profiles"]["Row"], "id" | "updated_at">;
        Update: Partial<Database["public"]["Tables"]["user_profiles"]["Insert"]>;
      };
    };
  };
};
