# 🗄️ Study Tracker - Database Structure Documentation

## 📋 Table of Contents
1. [Overview](#overview)
2. [Entity Relationship Diagram](#entity-relationship-diagram)
3. [Core Tables](#core-tables)
4. [Gamification Tables](#gamification-tables)
5. [Notes System Tables](#notes-system-tables)
6. [AI Features Tables](#ai-features-tables)
7. [Stage 4 Advanced Tables](#stage-4-advanced-tables)
7. [Relationships](#relationships)
8. [Indexes](#indexes)
9. [Row Level Security](#row-level-security)
10. [Functions & Triggers](#functions--triggers)

---

## 🎯 Overview

The Study Tracker database is built on **PostgreSQL** (via Supabase) with:
- **30+ tables** organized into logical modules
- **Row Level Security (RLS)** on all user-facing tables
- **UUID primary keys** for all tables
- **Comprehensive indexes** for performance
- **Foreign key constraints** for data integrity
- **Triggers** for automatic updates (streaks, timestamps)

---

## 📊 Entity Relationship Diagram

```mermaid
erDiagram
    %% Core Learning Structure
    users ||--o{ skills : creates
    skills ||--o{ roadmaps : has
    roadmaps ||--o{ topics : contains
    topics ||--o{ topics : "parent-child"
    skills ||--o{ sessions : tracks
    topics ||--o{ sessions : "optional link"
    
    %% Timetables
    users ||--o{ timetables : creates
    timetables ||--o{ slots : has
    slots ||--o{ slot_instances : generates
    slots ||--o{ sessions : "maps to"
    
    %% Gamification
    users ||--|| streaks : has
    users ||--|| user_progress : has
    users ||--o{ user_achievements : earns
    achievements ||--o{ user_achievements : "awarded to"
    topics ||--o{ quizzes : has
    quizzes ||--o{ quiz_attempts : "attempted by"
    users ||--o{ quiz_attempts : makes
    
    %% Notes System
    users ||--o{ notes : creates
    skills ||--o{ notes : "linked to"
    topics ||--o{ notes : "linked to"
    notes ||--o{ note_attachments : has
    notes ||--o{ note_links : links
    sessions ||--o{ note_links : "linked from"
    quiz_attempts ||--o{ note_links : "linked from"
    notes ||--o{ note_summaries : summarized
    
    %% AI Features
    notes ||--o{ flashcards : generates
    users ||--o{ flashcards : owns
    flashcards ||--o{ flashcard_reviews : reviewed
    users ||--o{ learning_plans : creates
    skills ||--o{ learning_plans : plans
    users ||--o{ study_suggestions : receives
    users ||--o{ performance_insights : has
    users ||--o{ weak_areas : tracked
    users ||--o{ ai_usage_log : logs
    
    %% Stage 4 Features
    users ||--o{ chat_conversations : has
    chat_conversations ||--o{ chat_messages : contains
    users ||--o{ skill_recommendations : receives
    topics ||--o{ topic_resources : has
    users ||--o{ resource_progress : tracks
    users ||--o{ journal_entries : writes
    users ||--o{ calendar_integrations : configures
    users ||--o{ calendar_events : schedules
    users ||--|| user_profiles : has
    users ||--o{ portfolio_snapshots : generates
    
    %% Relationships
    skill_relationships ||--o{ skill_recommendations : influences
```

---

## 📚 Core Tables

### 1. `skills`
Top-level skills that users are learning.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | Owner of the skill |
| `title` | TEXT | NOT NULL | Skill name (e.g., "JavaScript") |
| `description` | TEXT | | Optional description |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_skills_user_id`, `idx_skills_user_created`

---

### 2. `roadmaps`
Learning roadmaps for organizing topics within a skill.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Parent skill |
| `title` | TEXT | | Roadmap title |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_roadmaps_skill_id`

---

### 3. `topics`
Hierarchical topics and subtopics in a roadmap.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `roadmap_id` | UUID | FK → roadmaps(id) ON DELETE CASCADE | Parent roadmap |
| `parent_topic_id` | UUID | FK → topics(id) | For subtopics (nullable) |
| `title` | TEXT | NOT NULL | Topic name |
| `est_minutes` | INT | DEFAULT 0 | Estimated study time |
| `order_index` | INT | DEFAULT 0 | Display order |
| `completed_at` | TIMESTAMPTZ | | Completion timestamp (nullable) |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_topics_roadmap_id`, `idx_topics_parent_topic_id`, `idx_topics_skill_updated`

**Note**: Supports hierarchical structure (topics can have subtopics)

---

### 4. `sessions`
Manual time log entries for study sessions.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | User who logged session |
| `skill_id` | UUID | NOT NULL, FK → skills(id) ON DELETE CASCADE | Skill being studied |
| `topic_id` | UUID | FK → topics(id) ON DELETE SET NULL | Optional topic link |
| `date` | DATE | NOT NULL | Session date (supports retro-dating) |
| `duration_minutes` | INT | NOT NULL | Duration in minutes |
| `note` | TEXT | | Optional note |
| `mapped_slot_id` | UUID | FK → slots(id) ON DELETE SET NULL | Link to timetable slot |
| `is_extra_study` | BOOLEAN | DEFAULT false | Extra study beyond timetable |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: 
- `idx_sessions_user_id`
- `idx_sessions_skill_id`
- `idx_sessions_date`
- `idx_sessions_skill_date`

**Triggers**: Updates `streaks` table on insert

---

### 5. `timetables`
Weekly study timetables for planning recurring study slots.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | Owner |
| `skill_id` | UUID | FK → skills(id) ON DELETE SET NULL | Optional skill-specific timetable |
| `title` | TEXT | DEFAULT 'My Weekly Timetable' | Timetable name |
| `timezone` | TEXT | DEFAULT 'Asia/Kolkata' | Timezone |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_timetables_user_id`

---

### 6. `slots`
Recurring weekly time slots in a timetable.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `timetable_id` | UUID | FK → timetables(id) ON DELETE CASCADE | Parent timetable |
| `weekday` | INT | NOT NULL | 0-6 (0 = Sunday) |
| `start_time` | TIME | NOT NULL | Start time |
| `end_time` | TIME | NOT NULL | End time |
| `default_duration_minutes` | INT | | Default duration |
| `topic_id` | UUID | FK → topics(id) ON DELETE SET NULL | Optional default topic |
| `label` | TEXT | | Optional label |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_slots_timetable_id`

---

### 7. `slot_instances`
History of slot completions for specific dates.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `slot_id` | UUID | FK → slots(id) ON DELETE CASCADE | Parent slot |
| `date` | DATE | NOT NULL | Instance date |
| `status` | TEXT | DEFAULT 'pending' | pending\|done\|missed |
| `mapped_session_id` | UUID | FK → sessions(id) ON DELETE SET NULL | Linked session |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Unique Constraint**: `(slot_id, date)`

**Indexes**: `idx_slot_instances_slot_id`, `idx_slot_instances_date`

---

## 🎮 Gamification Tables

### 8. `streaks`
Tracks user study streaks (consecutive days).

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE, UNIQUE | User |
| `current_streak` | INT | DEFAULT 0 | Current consecutive days |
| `longest_streak` | INT | DEFAULT 0 | Best streak ever |
| `last_study_date` | DATE | | Last study date |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_streaks_user_id`

**Triggers**: Auto-updated on `sessions` insert

---

### 9. `user_progress`
User XP and level tracking.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE, UNIQUE | User |
| `total_xp` | INT | DEFAULT 0 | Total experience points |
| `level` | INT | DEFAULT 1 | Current level |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_user_progress_user_id`

**XP Calculation**: Based on sessions, quiz scores, achievements

---

### 10. `achievements`
Available achievements/badges.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `name` | TEXT | NOT NULL | Achievement name |
| `description` | TEXT | | Description |
| `icon` | TEXT | | Emoji/icon |
| `xp_reward` | INT | DEFAULT 0 | XP awarded |
| `condition` | JSONB | | Condition JSON (e.g., `{"type": "streak", "value": 7}`) |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Default Achievements**:
- 🎯 First Steps (complete first topic)
- 🔥 Week Warrior (7-day streak)
- 🌅 Early Bird (study before 9 AM)
- ⚡ Marathon (2+ hours in one day)
- 📚 Dedicated Learner (10 topics)
- ⚡ Speed Demon (topic in <30 min)
- 👑 Consistency King (30-day streak)
- 🏆 Master Learner (level 10)
- 🎓 Quiz Master (100% quiz score)
- 📝 Knowledge Seeker (5 quizzes)

---

### 11. `user_achievements`
Achievements earned by users.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `achievement_id` | UUID | FK → achievements(id) ON DELETE CASCADE | Achievement |
| `earned_at` | TIMESTAMPTZ | DEFAULT now() | When earned |

**Indexes**: `idx_user_achievements_user_id`, `idx_user_achievements_achievement_id`

---

### 12. `quizzes`
AI-generated quizzes for topics.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `topic_id` | UUID | FK → topics(id) ON DELETE CASCADE | Topic |
| `questions` | JSONB | NOT NULL | Array of questions with options |
| `difficulty` | TEXT | DEFAULT 'medium' | easy\|medium\|hard |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_quizzes_topic_id`

**Question Format**:
```json
{
  "question": "What is...?",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctAnswer": 0
}
```

---

### 13. `quiz_attempts`
User quiz attempt history.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `quiz_id` | UUID | FK → quizzes(id) ON DELETE CASCADE | Quiz |
| `score` | INT | NOT NULL | Correct answers |
| `total_questions` | INT | NOT NULL | Total questions |
| `answers` | JSONB | | User's answers array |
| `completed_at` | TIMESTAMPTZ | DEFAULT now() | Completion time |

**Indexes**: `idx_quiz_attempts_user_id`, `idx_quiz_attempts_quiz_id`

---

## 📝 Notes System Tables

### 14. `notes`
User notes linked to skills/topics.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | Owner |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Optional skill link |
| `topic_id` | UUID | FK → topics(id) ON DELETE CASCADE | Optional topic link |
| `title` | TEXT | | Note title |
| `body` | TEXT | | Note content (markdown) |
| `tags` | TEXT[] | DEFAULT ARRAY[] | Tags array |
| `is_favorite` | BOOLEAN | DEFAULT false | Favorite flag |
| `is_private` | BOOLEAN | DEFAULT true | Privacy flag |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |
| `document` | TSVECTOR | | Full-text search vector |

**Indexes**: 
- `idx_notes_user_id`
- `idx_notes_skill_id`
- `idx_notes_topic_id`
- `idx_notes_created_at`
- `idx_notes_is_favorite`
- `notes_document_idx` (GIN index for full-text search)

**Triggers**: Auto-updates `document` tsvector on insert/update

---

### 15. `note_attachments`
File attachments for notes.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `note_id` | UUID | FK → notes(id) ON DELETE CASCADE | Parent note |
| `filename` | TEXT | NOT NULL | File name |
| `url` | TEXT | NOT NULL | Storage URL |
| `content_type` | TEXT | | MIME type |
| `size_bytes` | INT | | File size |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_note_attachments_note_id`

---

### 16. `note_links`
Links notes to sessions or quiz attempts.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `note_id` | UUID | FK → notes(id) ON DELETE CASCADE | Note |
| `session_id` | UUID | FK → sessions(id) ON DELETE CASCADE | Optional session link |
| `quiz_attempt_id` | UUID | FK → quiz_attempts(id) ON DELETE CASCADE | Optional quiz link |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Constraint**: Exactly one of `session_id` or `quiz_attempt_id` must be set

**Indexes**: `idx_note_links_note_id`, `idx_note_links_session_id`, `idx_note_links_quiz_attempt_id`

---

## 🤖 AI Features Tables

### 17. `note_summaries`
AI-generated summaries of notes.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `note_id` | UUID | FK → notes(id) ON DELETE CASCADE, UNIQUE | Note |
| `summary` | TEXT | NOT NULL | Summary text |
| `key_points` | TEXT[] | DEFAULT ARRAY[] | Key points array |
| `concepts` | TEXT[] | DEFAULT ARRAY[] | Concepts array |
| `model_used` | TEXT | DEFAULT 'gpt-3.5-turbo' | AI model |
| `tokens_used` | INT | | Token count |
| `cost_usd` | DECIMAL(10,6) | | Cost in USD |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_note_summaries_note_id`

---

### 18. `flashcards`
AI-generated flashcards with spaced repetition (SM-2 algorithm).

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | Owner |
| `note_id` | UUID | FK → notes(id) ON DELETE CASCADE | Source note |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Optional skill link |
| `topic_id` | UUID | FK → topics(id) ON DELETE CASCADE | Optional topic link |
| `question` | TEXT | NOT NULL | Question |
| `answer` | TEXT | NOT NULL | Answer |
| `last_reviewed` | TIMESTAMPTZ | | Last review time |
| `next_review` | TIMESTAMPTZ | | Next review time |
| `ease_factor` | DECIMAL | DEFAULT 2.5 | Difficulty (1.3-2.5+) |
| `repetitions` | INT | DEFAULT 0 | Successful reviews |
| `interval_days` | INT | DEFAULT 1 | Current interval |
| `total_reviews` | INT | DEFAULT 0 | Total review count |
| `correct_reviews` | INT | DEFAULT 0 | Correct review count |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: 
- `idx_flashcards_user_id`
- `idx_flashcards_note_id`
- `idx_flashcards_next_review` (for due cards query)
- `idx_flashcards_skill_id`

**Algorithm**: SM-2 Spaced Repetition

---

### 19. `flashcard_reviews`
History of flashcard reviews.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `flashcard_id` | UUID | FK → flashcards(id) ON DELETE CASCADE | Flashcard |
| `user_id` | UUID | NOT NULL, FK → auth.users | User |
| `quality` | INT | NOT NULL, CHECK (0-5) | Review quality (0=blackout, 5=perfect) |
| `time_spent_seconds` | INT | | Time spent |
| `reviewed_at` | TIMESTAMPTZ | DEFAULT now() | Review time |

**Indexes**: `idx_flashcard_reviews_flashcard`, `idx_flashcard_reviews_user`

---

### 20. `learning_plans`
AI-generated personalized learning plans.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | Owner |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Target skill |
| `goal_description` | TEXT | NOT NULL | User's goal |
| `target_days` | INT | NOT NULL | Target days |
| `hours_per_day` | DECIMAL | NOT NULL | Hours per day |
| `current_level` | TEXT | DEFAULT 'beginner' | beginner\|intermediate\|advanced |
| `generated_plan` | JSONB | NOT NULL | Full plan structure |
| `status` | TEXT | DEFAULT 'active' | active\|completed\|paused\|abandoned |
| `completion_percentage` | DECIMAL | DEFAULT 0 | Progress percentage |
| `model_used` | TEXT | DEFAULT 'gpt-4' | AI model |
| `tokens_used` | INT | | Token count |
| `cost_usd` | DECIMAL(10,6) | | Cost |
| `started_at` | TIMESTAMPTZ | DEFAULT now() | Start time |
| `completed_at` | TIMESTAMPTZ | | Completion time |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_learning_plans_user`, `idx_learning_plans_skill`

---

### 21. `study_suggestions`
AI-generated study suggestions.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | User |
| `suggestion_type` | TEXT | NOT NULL | review\|continue\|new\|timing\|weak_area |
| `priority` | TEXT | DEFAULT 'medium' | low\|medium\|high |
| `message` | TEXT | NOT NULL | Suggestion text |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Optional skill link |
| `topic_id` | UUID | FK → topics(id) ON DELETE CASCADE | Optional topic link |
| `action_url` | TEXT | | Deep link URL |
| `action_taken` | BOOLEAN | DEFAULT false | User acted on it |
| `dismissed` | BOOLEAN | DEFAULT false | User dismissed |
| `acted_at` | TIMESTAMPTZ | | Action time |
| `relevance_score` | DECIMAL | | Relevance (0-1) |
| `expires_at` | TIMESTAMPTZ | | Expiration time |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_study_suggestions_user`, `idx_study_suggestions_active`

---

### 22. `performance_insights`
AI-generated performance analytics.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | User |
| `period_start` | DATE | NOT NULL | Period start |
| `period_end` | DATE | NOT NULL | Period end |
| `total_study_time_minutes` | INT | DEFAULT 0 | Total minutes |
| `avg_session_duration_minutes` | DECIMAL | | Average duration |
| `total_sessions` | INT | DEFAULT 0 | Session count |
| `topics_completed` | INT | DEFAULT 0 | Topics completed |
| `quiz_attempts` | INT | DEFAULT 0 | Quiz attempts |
| `avg_quiz_score` | DECIMAL | | Average score |
| `best_study_hour` | INT | | Hour (0-23) |
| `most_productive_day` | TEXT | | Day name |
| `avg_focus_time_minutes` | DECIMAL | | Focus time |
| `improvement_areas` | TEXT[] | | Areas improved |
| `weak_areas` | TEXT[] | | Areas needing work |
| `ai_insights` | TEXT[] | | AI insights |
| `recommendations` | TEXT[] | | Recommendations |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_performance_insights_user`, `idx_performance_insights_user_period` (UNIQUE)

---

### 23. `weak_areas`
Tracks topics/skills needing review.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | User |
| `topic_id` | UUID | FK → topics(id) ON DELETE CASCADE | Topic |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Skill |
| `avg_quiz_score` | DECIMAL | | Average quiz score |
| `total_attempts` | INT | DEFAULT 0 | Quiz attempts |
| `time_since_last_study_days` | INT | | Days since last study |
| `priority_score` | DECIMAL | | Calculated priority |
| `status` | TEXT | DEFAULT 'needs_review' | needs_review\|reviewing\|improved\|mastered |
| `suggested_action` | TEXT | | Suggested action |
| `recommended_resources` | TEXT[] | | Resource URLs |
| `first_detected` | TIMESTAMPTZ | DEFAULT now() | Detection time |
| `last_checked` | TIMESTAMPTZ | DEFAULT now() | Last check |
| `resolved_at` | TIMESTAMPTZ | | Resolution time |

**Indexes**: `idx_weak_areas_user`, `idx_weak_areas_priority`, `idx_weak_areas_user_topic` (UNIQUE)

---

### 24. `ai_usage_log`
Tracks AI API usage for cost control.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users | User |
| `feature` | TEXT | NOT NULL | Feature name |
| `model` | TEXT | DEFAULT 'gemini-pro' | AI model |
| `prompt_tokens` | INT | DEFAULT 0 | Prompt tokens |
| `completion_tokens` | INT | DEFAULT 0 | Completion tokens |
| `total_tokens` | INT | DEFAULT 0 | Total tokens |
| `cost_usd` | DECIMAL(10,6) | DEFAULT 0.00 | Cost |
| `response_time_ms` | INT | | Response time |
| `cache_hit` | BOOLEAN | DEFAULT false | Cache hit |
| `error` | TEXT | | Error message |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_ai_usage_log_user`, `idx_ai_usage_log_feature`

---

## 🚀 Stage 4 Advanced Tables

### 25. `chat_conversations`
AI chat companion conversations.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `title` | TEXT | DEFAULT 'New Conversation' | Conversation title |
| `context_summary` | JSONB | | Skills/topics mentioned |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_chat_conversations_user`

---

### 26. `chat_messages`
Messages in chat conversations.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `conversation_id` | UUID | FK → chat_conversations(id) ON DELETE CASCADE | Conversation |
| `role` | TEXT | NOT NULL | user\|assistant\|system |
| `content` | TEXT | NOT NULL | Message content |
| `context_used` | JSONB | | Context used for response |
| `tokens_used` | INT | DEFAULT 0 | Token count |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_chat_messages_conversation`

---

### 27. `skill_relationships`
Predefined skill relationship graph.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `from_skill` | TEXT | NOT NULL | Source skill name |
| `to_skill` | TEXT | NOT NULL | Target skill name |
| `relationship_type` | TEXT | NOT NULL | prerequisite\|recommended_next\|related\|complementary |
| `strength` | INT | DEFAULT 5, CHECK (1-10) | Relationship strength |
| `reason` | TEXT | | Explanation |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Unique Constraint**: `(from_skill, to_skill, relationship_type)`

**Indexes**: `idx_skill_relationships_from`

**Seed Data**: Pre-populated with common skill relationships (JavaScript→React, Python→Django, etc.)

---

### 28. `skill_recommendations`
User-specific skill recommendations.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `skill_name` | TEXT | NOT NULL | Recommended skill |
| `reason` | TEXT | NOT NULL | Why recommended |
| `confidence_score` | DECIMAL(3,2) | CHECK (0-1) | Confidence (0-1) |
| `based_on_skills` | TEXT[] | | Completed skills that led to this |
| `status` | TEXT | DEFAULT 'pending' | pending\|accepted\|dismissed\|in_progress |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_skill_recommendations_user`

---

### 29. `topic_resources`
YouTube videos, courses, articles for topics.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `topic_id` | UUID | FK → topics(id) ON DELETE CASCADE | Topic |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Skill |
| `user_id` | UUID | FK → auth.users(id) ON DELETE CASCADE | Creator |
| `type` | TEXT | NOT NULL | youtube\|udemy\|coursera\|article\|documentation\|book\|other |
| `title` | TEXT | NOT NULL | Resource title |
| `url` | TEXT | NOT NULL | Resource URL |
| `thumbnail_url` | TEXT | | Thumbnail URL |
| `duration` | TEXT | | Duration (e.g., "10:30") |
| `provider` | TEXT | | Provider name |
| `is_free` | BOOLEAN | DEFAULT true | Free flag |
| `ai_suggested` | BOOLEAN | DEFAULT false | AI suggested |
| `rating` | DECIMAL(2,1) | CHECK (0-5) | Rating |
| `metadata` | JSONB | | Additional metadata |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_topic_resources_topic`, `idx_topic_resources_skill`

---

### 30. `resource_progress`
User progress on resources (videos/courses).

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `resource_id` | UUID | FK → topic_resources(id) ON DELETE CASCADE | Resource |
| `progress_percentage` | INT | DEFAULT 0, CHECK (0-100) | Progress % |
| `progress_seconds` | INT | DEFAULT 0 | Video progress (seconds) |
| `total_seconds` | INT | | Total duration (seconds) |
| `completed` | BOOLEAN | DEFAULT false | Completion flag |
| `notes` | TEXT | | User notes |
| `last_accessed_at` | TIMESTAMPTZ | DEFAULT now() | Last access |
| `completed_at` | TIMESTAMPTZ | | Completion time |

**Unique Constraint**: `(user_id, resource_id)`

**Indexes**: `idx_resource_progress_user`

---

### 31. `journal_entries`
Daily progress journal entries.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `entry_date` | DATE | NOT NULL | Entry date |
| `mood` | TEXT | | great\|good\|okay\|struggling\|need_break |
| `energy_level` | INT | CHECK (1-5) | Energy level |
| `what_learned` | TEXT | | What learned today |
| `challenges` | TEXT | | Challenges faced |
| `wins` | TEXT | | Wins/achievements |
| `goals_tomorrow` | TEXT | | Tomorrow's goals |
| `reflection` | TEXT | | Reflection |
| `study_time_minutes` | INT | DEFAULT 0 | Study time |
| `topics_covered` | TEXT[] | | Topics covered |
| `is_public` | BOOLEAN | DEFAULT false | Public flag |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Unique Constraint**: `(user_id, entry_date)`

**Indexes**: `idx_journal_entries_user_date`

---

### 32. `calendar_integrations`
Calendar sync settings (Google, Outlook, etc.).

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE, UNIQUE | User |
| `provider` | TEXT | NOT NULL | google\|outlook\|apple\|ical |
| `access_token` | TEXT | | Encrypted access token |
| `refresh_token` | TEXT | | Encrypted refresh token |
| `calendar_id` | TEXT | | Calendar ID |
| `sync_enabled` | BOOLEAN | DEFAULT true | Sync enabled |
| `last_sync_at` | TIMESTAMPTZ | | Last sync time |
| `sync_settings` | JSONB | DEFAULT '{"auto_create_events": true, "reminder_minutes": 15}' | Settings |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

---

### 33. `calendar_events`
Synced calendar events.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `skill_id` | UUID | FK → skills(id) ON DELETE CASCADE | Skill |
| `topic_id` | UUID | FK → topics(id) ON DELETE CASCADE | Topic |
| `learning_plan_id` | UUID | FK → learning_plans(id) ON DELETE CASCADE | Learning plan |
| `event_type` | TEXT | NOT NULL | study_session\|review\|quiz\|break\|milestone |
| `title` | TEXT | NOT NULL | Event title |
| `description` | TEXT | | Description |
| `start_time` | TIMESTAMPTZ | NOT NULL | Start time |
| `end_time` | TIMESTAMPTZ | NOT NULL | End time |
| `all_day` | BOOLEAN | DEFAULT false | All-day flag |
| `reminder_minutes` | INT | | Reminder minutes |
| `external_event_id` | TEXT | | External calendar ID |
| `status` | TEXT | DEFAULT 'scheduled' | scheduled\|completed\|cancelled\|rescheduled |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_calendar_events_user_time`, `idx_calendar_events_skill`

---

### 34. `user_profiles`
Enhanced user profiles with avatars.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE, UNIQUE | User |
| `full_name` | TEXT | | Full name |
| `display_name` | TEXT | | Display name |
| `bio` | TEXT | | Bio |
| `avatar_url` | TEXT | | Avatar URL |
| `avatar_type` | TEXT | DEFAULT 'default' | default\|uploaded\|generated |
| `avatar_seed` | TEXT | | DiceBear API seed |
| `location` | TEXT | | Location |
| `timezone` | TEXT | DEFAULT 'UTC' | Timezone |
| `preferred_language` | TEXT | DEFAULT 'en' | Language |
| `study_goal_hours_per_week` | INT | | Goal hours |
| `learning_style` | TEXT[] | | Learning styles |
| `interests` | TEXT[] | | Interests |
| `career_goals` | TEXT | | Career goals |
| `is_public` | BOOLEAN | DEFAULT false | Public profile |
| `social_links` | JSONB | | Social links |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | Last update |

**Indexes**: `idx_user_profiles_user`

---

### 35. `portfolio_snapshots`
Portfolio export snapshots.

| Column | Type | Constraints | Description |
|--------|------|------------|-------------|
| `id` | UUID | PRIMARY KEY | Unique identifier |
| `user_id` | UUID | NOT NULL, FK → auth.users(id) ON DELETE CASCADE | User |
| `snapshot_date` | DATE | NOT NULL, DEFAULT CURRENT_DATE | Snapshot date |
| `total_hours` | DECIMAL(10,2) | | Total hours |
| `skills_completed` | INT | | Skills completed |
| `topics_completed` | INT | | Topics completed |
| `average_quiz_score` | DECIMAL(5,2) | | Avg quiz score |
| `current_streak` | INT | | Current streak |
| `total_xp` | INT | | Total XP |
| `achievements_earned` | INT | | Achievements |
| `data` | JSONB | NOT NULL | Full snapshot data |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | Creation timestamp |

**Indexes**: `idx_portfolio_snapshots_user`

---

## 🔗 Relationships Summary

### One-to-Many
- `users` → `skills`
- `users` → `sessions`
- `users` → `timetables`
- `users` → `notes`
- `skills` → `roadmaps`
- `roadmaps` → `topics`
- `topics` → `topics` (self-referential, for subtopics)
- `timetables` → `slots`
- `slots` → `slot_instances`
- `topics` → `quizzes`
- `notes` → `note_attachments`
- `notes` → `note_links`
- `notes` → `flashcards`
- `flashcards` → `flashcard_reviews`
- `chat_conversations` → `chat_messages`

### One-to-One
- `users` → `streaks`
- `users` → `user_progress`
- `users` → `user_profiles`
- `users` → `calendar_integrations`
- `notes` → `note_summaries`

### Many-to-Many (via junction tables)
- `users` ↔ `achievements` (via `user_achievements`)
- `users` ↔ `topic_resources` (via `resource_progress`)

---

## 📇 Indexes

### Performance Indexes
All foreign keys have indexes for fast joins:
- `idx_skills_user_id`
- `idx_sessions_user_id`, `idx_sessions_skill_id`, `idx_sessions_date`
- `idx_topics_roadmap_id`, `idx_topics_parent_topic_id`
- `idx_flashcards_next_review` (for due cards query)
- `idx_notes_document_idx` (GIN index for full-text search)
- And 50+ more indexes...

### Composite Indexes
- `(user_id, created_at DESC)` for recent items
- `(user_id, status)` for filtered queries
- `(user_id, date DESC)` for session history

---

## 🔒 Row Level Security (RLS)

All user-facing tables have RLS enabled with policies:

### Pattern
```sql
-- Users can only see their own data
CREATE POLICY "Users can view their own X"
  ON table_name FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert their own data
CREATE POLICY "Users can insert their own X"
  ON table_name FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own data
CREATE POLICY "Users can update their own X"
  ON table_name FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can only delete their own data
CREATE POLICY "Users can delete their own X"
  ON table_name FOR DELETE
  USING (auth.uid() = user_id);
```

### Public Tables
- `achievements` - Public read access
- `skill_relationships` - Public read access
- `topic_resources` - Public read access

---

## ⚙️ Functions & Triggers

### Functions

#### `update_streak()`
Automatically updates user streaks when sessions are created.

#### `update_flashcard_spaced_repetition(flashcard_id, quality)`
Updates flashcard review schedule using SM-2 algorithm.

#### `calculate_weak_areas(user_id)`
Calculates topics/skills needing review based on quiz scores and recency.

#### `get_user_learning_context(user_id)`
Returns JSONB context for AI features (skills, topics, notes, weak areas).

#### `update_updated_at_column()`
Generic function to update `updated_at` timestamp.

### Triggers

#### `trigger_update_streak`
- **Table**: `sessions`
- **Event**: AFTER INSERT
- **Action**: Updates `streaks` table

#### `tsvectorupdate`
- **Table**: `notes`
- **Event**: BEFORE INSERT OR UPDATE
- **Action**: Updates `document` tsvector for full-text search

#### `notes_updated_at`
- **Table**: `notes`
- **Event**: BEFORE UPDATE
- **Action**: Updates `updated_at` timestamp

#### Multiple `update_*_updated_at` triggers
Auto-update `updated_at` on various tables.

---

## 📊 Database Statistics

- **Total Tables**: 35+
- **Total Indexes**: 60+
- **Total Functions**: 5+
- **Total Triggers**: 10+
- **RLS Policies**: 80+

---

**Last Updated**: 2024
**Version**: 1.0.0



