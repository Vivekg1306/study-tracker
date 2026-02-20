#!/usr/bin/env node
/**
 * Create Admin User Script for Study Tracker
 * 
 * This script creates an admin user using Supabase Admin API
 * 
 * Usage:
 *   node create-admin-user.js
 * 
 * Make sure SUPABASE_URL and SUPABASE_SERVICE_KEY are set in .env
 */

// Load environment variables from apps/api/.env
const path = require('path');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

// Load .env from apps/api directory
dotenv.config({ path: path.join(__dirname, 'apps', 'api', '.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
  console.error('   Please set these in your .env file');
  process.exit(1);
}

// Use service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function createAdminUser() {
  console.log('🔐 Creating admin user...\n');

  const adminEmail = 'admin@studytracker.com';
  const adminPassword = 'Admin123456!';
  const adminName = 'Admin User';

  try {
    // Create user in auth.users
    console.log('1. Creating auth user...');
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: adminName,
        role: 'admin'
      }
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        console.log('⚠️  User already exists. Updating profile...');
        // Get existing user
        const { data: existingUser } = await supabase.auth.admin.listUsers();
        const user = existingUser?.users?.find(u => u.email === adminEmail);
        
        if (!user) {
          console.error('❌ Could not find existing user');
          process.exit(1);
        }
        
        await createUserProfile(user.id, adminName);
        return;
      }
      throw authError;
    }

    if (!authData.user) {
      throw new Error('No user data returned');
    }

    const userId = authData.user.id;
    console.log(`✅ Auth user created: ${userId}\n`);

    // Create user profile
    await createUserProfile(userId, adminName);

    console.log('\n🎉 Admin user created successfully!\n');
    console.log('📧 Credentials:');
    console.log(`   Email: ${adminEmail}`);
    console.log(`   Password: ${adminPassword}\n`);
    console.log('💡 You can now login with these credentials\n');

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  }
}

async function createUserProfile(userId, fullName) {
  console.log('2. Creating user profile...');
  
  const { error: profileError } = await supabase
    .from('user_profiles')
    .upsert({
      user_id: userId,
      full_name: fullName,
      display_name: 'Admin',
      bio: 'Administrator account for Study Tracker',
      avatar_type: 'default',
      is_public: false,
      study_goal_hours_per_week: 20
    }, {
      onConflict: 'user_id'
    });

  if (profileError) {
    console.error('⚠️  Profile error (may already exist):', profileError.message);
  } else {
    console.log('✅ User profile created\n');
  }

  console.log('3. Creating user progress...');
  const { error: progressError } = await supabase
    .from('user_progress')
    .upsert({
      user_id: userId,
      total_xp: 0,
      level: 1
    }, {
      onConflict: 'user_id'
    });

  if (progressError) {
    console.error('⚠️  Progress error (may already exist):', progressError.message);
  } else {
    console.log('✅ User progress created\n');
  }

  console.log('4. Creating streak entry...');
  const { error: streakError } = await supabase
    .from('streaks')
    .upsert({
      user_id: userId,
      current_streak: 0,
      longest_streak: 0
    }, {
      onConflict: 'user_id'
    });

  if (streakError) {
    console.error('⚠️  Streak error (may already exist):', streakError.message);
  } else {
    console.log('✅ Streak entry created\n');
  }
}

createAdminUser();

