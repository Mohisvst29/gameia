-- Ella Jam3eya - Migration Script
-- Run this SQL in Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- This script safely adds new columns and tables without affecting existing data

-- 1. Add shares column to members table (if not exists)
ALTER TABLE members ADD COLUMN IF NOT EXISTS shares DECIMAL(4,2) NOT NULL DEFAULT 1.0;

-- 2. Add profile_image column to members table (if not exists)
ALTER TABLE members ADD COLUMN IF NOT EXISTS profile_image TEXT;

-- 3. Create user_profiles table for admin and member profile images
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_key TEXT NOT NULL UNIQUE,
  profile_image TEXT,
  display_name TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Add index for user_profiles
CREATE INDEX IF NOT EXISTS idx_user_profiles_key ON user_profiles(user_key);

-- 5. Enable RLS on user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- 6. Allow public access on user_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'user_profiles' AND policyname = 'Allow all operations on user_profiles'
  ) THEN
    CREATE POLICY "Allow all operations on user_profiles" ON user_profiles FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
