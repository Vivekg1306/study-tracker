-- ==========================================
-- Create Admin/Demo User for Study Tracker
-- ==========================================
-- Run this in Supabase SQL Editor
-- Make sure you're using the service_role key or have admin privileges

-- Method 1: Using Supabase Auth Admin Function (Recommended)
-- This creates a user in auth.users table

DO $$
DECLARE
  new_user_id UUID;
BEGIN
  -- Create user in auth.users
  -- Note: This requires admin privileges or service_role key
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', -- instance_id
    gen_random_uuid(), -- id (will be set below)
    'authenticated',
    'authenticated',
    'admin@studytracker.com', -- Change this email
    crypt('Admin123456!', gen_salt('bf')), -- Change this password (bcrypt hash)
    NOW(), -- email_confirmed_at (auto-confirm)
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    '{"full_name": "Admin User", "role": "admin"}'::jsonb,
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
  ) RETURNING id INTO new_user_id;

  -- Create user profile
  INSERT INTO user_profiles (
    user_id,
    full_name,
    display_name,
    bio,
    avatar_type,
    is_public,
    study_goal_hours_per_week,
    created_at,
    updated_at
  ) VALUES (
    new_user_id,
    'Admin User',
    'Admin',
    'Administrator account for Study Tracker',
    'default',
    false,
    20,
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Create user progress entry
  INSERT INTO user_progress (
    user_id,
    total_xp,
    level,
    created_at,
    updated_at
  ) VALUES (
    new_user_id,
    0,
    1,
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO NOTHING;

  -- Create streak entry
  INSERT INTO streaks (
    user_id,
    current_streak,
    longest_streak,
    created_at,
    updated_at
  ) VALUES (
    new_user_id,
    0,
    0,
    NOW(),
    NOW()
  )
  ON CONFLICT DO NOTHING;

  RAISE NOTICE '✅ Admin user created successfully!';
  RAISE NOTICE '   User ID: %', new_user_id;
  RAISE NOTICE '   Email: admin@studytracker.com';
  RAISE NOTICE '   Password: Admin123456!';
END $$;

-- ==========================================
-- Alternative Method 2: Using Supabase Admin API (Easier)
-- ==========================================
-- If the SQL above doesn't work, use this Node.js script instead:
-- See: create-admin-user.js

-- ==========================================
-- Method 3: Via Supabase Dashboard (Easiest)
-- ==========================================
-- 1. Go to Supabase Dashboard → Authentication → Users
-- 2. Click "Add User" → "Create new user"
-- 3. Enter:
--    - Email: admin@studytracker.com
--    - Password: Admin123456!
--    - Auto Confirm User: ✅ (checked)
-- 4. Click "Create User"
-- 5. Copy the User ID
-- 6. Run the profile creation SQL below with that User ID

-- ==========================================
-- Create Profile for Existing User (Use after Method 3)
-- ==========================================
-- Replace 'USER_ID_HERE' with the actual user ID from Supabase Dashboard

/*
INSERT INTO user_profiles (
  user_id,
  full_name,
  display_name,
  bio,
  avatar_type,
  is_public,
  study_goal_hours_per_week,
  created_at,
  updated_at
) VALUES (
  'USER_ID_HERE'::UUID, -- Replace with actual user ID
  'Admin User',
  'Admin',
  'Administrator account for Study Tracker',
  'default',
  false,
  20,
  NOW(),
  NOW()
)
ON CONFLICT (user_id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  display_name = EXCLUDED.display_name,
  updated_at = NOW();

INSERT INTO user_progress (
  user_id,
  total_xp,
  level,
  created_at,
  updated_at
) VALUES (
  'USER_ID_HERE'::UUID, -- Replace with actual user ID
  0,
  1,
  NOW(),
  NOW()
)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO streaks (
  user_id,
  current_streak,
  longest_streak,
  created_at,
  updated_at
) VALUES (
  'USER_ID_HERE'::UUID, -- Replace with actual user ID
  0,
  0,
  NOW(),
  NOW()
)
ON CONFLICT DO NOTHING;
*/

