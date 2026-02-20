#!/usr/bin/env tsx
/**
 * Seed script for Study Tracker
 * 
 * Usage:
 *   pnpm tsx scripts/seed.ts
 * 
 * Make sure to set SUPABASE_URL and SUPABASE_SERVICE_KEY in .env
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function seed() {
  console.log('🌱 Starting seed process...\n');

  // Create a test user
  console.log('Creating test user...');
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: 'demo@studytracker.com',
    password: 'demo123456',
  });

  if (authError) {
    console.error('Error creating user:', authError.message);
    return;
  }

  const userId = authData.user?.id;
  if (!userId) {
    console.error('No user ID returned');
    return;
  }

  console.log(`✓ Created user: ${userId}\n`);

  // Create a skill
  console.log('Creating Java Programming skill...');
  const { data: skill, error: skillError } = await supabase
    .from('skills')
    .insert({
      user_id: userId,
      title: 'Java Programming',
      description: 'Master Java from basics to advanced OOP concepts',
    })
    .select()
    .single();

  if (skillError) {
    console.error('Error creating skill:', skillError.message);
    return;
  }

  console.log(`✓ Created skill: ${skill.id}\n`);

  // Create a roadmap
  console.log('Creating roadmap...');
  const { data: roadmap, error: roadmapError } = await supabase
    .from('roadmaps')
    .insert({
      skill_id: skill.id,
      title: 'Java Fundamentals',
    })
    .select()
    .single();

  if (roadmapError) {
    console.error('Error creating roadmap:', roadmapError.message);
    return;
  }

  console.log(`✓ Created roadmap: ${roadmap.id}\n`);

  // Create topics
  console.log('Creating topics...');
  const topics = [
    { title: 'Variables and Data Types', est_minutes: 120, order_index: 0 },
    { title: 'Control Flow (if/else, loops)', est_minutes: 180, order_index: 1 },
    { title: 'Object-Oriented Programming', est_minutes: 240, order_index: 2 },
    { title: 'Inheritance and Polymorphism', est_minutes: 200, order_index: 3 },
    { title: 'Collections Framework', est_minutes: 180, order_index: 4 },
  ];

  for (const topic of topics) {
    const { error: topicError } = await supabase.from('topics').insert({
      roadmap_id: roadmap.id,
      ...topic,
    });

    if (topicError) {
      console.error(`Error creating topic "${topic.title}":`, topicError.message);
    } else {
      console.log(`✓ Created topic: ${topic.title}`);
    }
  }

  console.log();

  // Create some sessions
  console.log('Creating sample sessions...');
  const sessions = [
    { date: '2024-01-15', duration_minutes: 60, note: 'Started with variables' },
    { date: '2024-01-16', duration_minutes: 90, note: 'Practiced data types' },
    { date: '2024-01-17', duration_minutes: 45, note: 'Reviewed control flow' },
  ];

  for (const session of sessions) {
    const { error: sessionError } = await supabase.from('sessions').insert({
      user_id: userId,
      skill_id: skill.id,
      ...session,
    });

    if (sessionError) {
      console.error(`Error creating session:`, sessionError.message);
    } else {
      console.log(`✓ Created session: ${session.date} (${session.duration_minutes}m)`);
    }
  }

  console.log();

  // Create a timetable
  console.log('Creating timetable...');
  const { data: timetable, error: timetableError } = await supabase
    .from('timetables')
    .insert({
      user_id: userId,
      skill_id: skill.id,
      title: 'Weekly Java Study Schedule',
      timezone: 'Asia/Kolkata',
    })
    .select()
    .single();

  if (timetableError) {
    console.error('Error creating timetable:', timetableError.message);
    return;
  }

  console.log(`✓ Created timetable: ${timetable.id}\n`);

  // Create time slots
  console.log('Creating time slots...');
  const slots = [
    { weekday: 1, start_time: '19:00', end_time: '20:00', label: 'Monday Evening' },
    { weekday: 3, start_time: '19:00', end_time: '20:30', label: 'Wednesday Study' },
    { weekday: 5, start_time: '18:00', end_time: '19:30', label: 'Friday Deep Dive' },
  ];

  for (const slot of slots) {
    const { error: slotError } = await supabase.from('slots').insert({
      timetable_id: timetable.id,
      ...slot,
      default_duration_minutes: 60,
    });

    if (slotError) {
      console.error(`Error creating slot:`, slotError.message);
    } else {
      console.log(`✓ Created slot: ${slot.label}`);
    }
  }

  console.log('\n✅ Seed completed successfully!\n');
  console.log('📧 Demo credentials:');
  console.log('   Email: demo@studytracker.com');
  console.log('   Password: demo123456\n');
}

seed()
  .then(() => {
    console.log('Done!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });


