-- Ella Jam3eya Database Schema
-- Run this SQL in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Jam3eyas table (savings groups)
CREATE TABLE IF NOT EXISTS jam3eyas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  monthly_amount NUMERIC NOT NULL,
  total_months INTEGER NOT NULL,
  start_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Members table
CREATE TABLE IF NOT EXISTS members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  jam3eya_id UUID NOT NULL REFERENCES jam3eyas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  payout_order INTEGER NOT NULL,
  shares DECIMAL(4,2) NOT NULL DEFAULT 1.0,
  profile_image TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  join_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Payments table (tracks monthly payments by members)
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  jam3eya_id UUID NOT NULL REFERENCES jam3eyas(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  month_number INTEGER NOT NULL,
  paid BOOLEAN DEFAULT FALSE,
  paid_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(member_id, month_number)
);

-- Payouts table (tracks when members receive their payout)
CREATE TABLE IF NOT EXISTS payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  jam3eya_id UUID NOT NULL REFERENCES jam3eyas(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  month_number INTEGER NOT NULL,
  received BOOLEAN DEFAULT FALSE,
  received_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(member_id, month_number)
);

-- User profiles table (stores profile images for admin and members)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_key TEXT NOT NULL UNIQUE,
  profile_image TEXT,
  display_name TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_members_jam3eya ON members(jam3eya_id);
CREATE INDEX IF NOT EXISTS idx_payments_jam3eya ON payments(jam3eya_id);
CREATE INDEX IF NOT EXISTS idx_payments_member ON payments(member_id);
CREATE INDEX IF NOT EXISTS idx_payouts_jam3eya ON payouts(jam3eya_id);
CREATE INDEX IF NOT EXISTS idx_payouts_member ON payouts(member_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_key ON user_profiles(user_key);

-- Row Level Security (RLS) - Enable for all tables
ALTER TABLE jam3eyas ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Allow public access for now (since we use fixed admin credentials)
CREATE POLICY "Allow all operations on jam3eyas" ON jam3eyas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on members" ON members FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on payments" ON payments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on payouts" ON payouts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on user_profiles" ON user_profiles FOR ALL USING (true) WITH CHECK (true);
