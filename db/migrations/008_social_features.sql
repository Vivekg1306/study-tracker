-- =====================================================
-- SOCIAL FEATURES DATABASE SCHEMA
-- Migration: 008_social_features.sql
-- Features: Study Groups, Accountability Partners, 
--           Share Achievements, Community Flashcards, Study Rooms
-- =====================================================

-- =====================================================
-- 1. STUDY GROUPS
-- =====================================================

-- Study Groups Table
CREATE TABLE IF NOT EXISTS study_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    avatar_url TEXT,
    cover_image_url TEXT,
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    is_public BOOLEAN DEFAULT true,
    invite_code VARCHAR(20) UNIQUE,
    max_members INTEGER DEFAULT 50,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group Members Table
CREATE TABLE IF NOT EXISTS group_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'moderator', 'member')),
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- Group Messages (Chat)
CREATE TABLE IF NOT EXISTS group_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'system')),
    reply_to_id UUID REFERENCES group_messages(id) ON DELETE SET NULL,
    is_pinned BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group Study Sessions (Scheduled group study times)
CREATE TABLE IF NOT EXISTS group_study_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ NOT NULL,
    is_recurring BOOLEAN DEFAULT false,
    recurrence_rule VARCHAR(100), -- RRULE format
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group Goals (Shared goals for the group)
CREATE TABLE IF NOT EXISTS group_goals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    target_value INTEGER NOT NULL,
    current_value INTEGER DEFAULT 0,
    goal_type VARCHAR(50) NOT NULL, -- 'total_hours', 'sessions', 'streak_days'
    deadline TIMESTAMPTZ,
    is_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group Leaderboard (Weekly/Monthly stats)
CREATE TABLE IF NOT EXISTS group_leaderboard (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    period_type VARCHAR(20) NOT NULL CHECK (period_type IN ('weekly', 'monthly', 'all_time')),
    period_start DATE NOT NULL,
    total_minutes INTEGER DEFAULT 0,
    sessions_count INTEGER DEFAULT 0,
    streak_days INTEGER DEFAULT 0,
    xp_earned INTEGER DEFAULT 0,
    rank INTEGER,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(group_id, user_id, period_type, period_start)
);

-- =====================================================
-- 2. ACCOUNTABILITY PARTNERS
-- =====================================================

-- Partner Requests
CREATE TABLE IF NOT EXISTS partner_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    to_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    message TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    responded_at TIMESTAMPTZ,
    UNIQUE(from_user_id, to_user_id)
);

-- Active Partnerships
CREATE TABLE IF NOT EXISTS accountability_partners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user1_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user2_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    check_in_frequency VARCHAR(20) DEFAULT 'daily' CHECK (check_in_frequency IN ('daily', 'weekly', 'custom')),
    shared_goals JSONB DEFAULT '[]',
    UNIQUE(user1_id, user2_id)
);

-- Partner Check-ins
CREATE TABLE IF NOT EXISTS partner_check_ins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partnership_id UUID NOT NULL REFERENCES accountability_partners(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    check_in_date DATE NOT NULL,
    mood VARCHAR(20) CHECK (mood IN ('great', 'good', 'okay', 'struggling')),
    goals_completed INTEGER DEFAULT 0,
    goals_total INTEGER DEFAULT 0,
    notes TEXT,
    study_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(partnership_id, user_id, check_in_date)
);

-- Partner Messages (Private chat)
CREATE TABLE IF NOT EXISTS partner_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partnership_id UUID NOT NULL REFERENCES accountability_partners(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 3. SHARED ACHIEVEMENTS
-- =====================================================

-- Shared Achievement Posts
CREATE TABLE IF NOT EXISTS shared_achievements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    achievement_id UUID REFERENCES achievements(id) ON DELETE SET NULL,
    share_type VARCHAR(50) NOT NULL, -- 'achievement', 'milestone', 'streak', 'level_up', 'custom'
    title VARCHAR(200) NOT NULL,
    description TEXT,
    image_url TEXT,
    metadata JSONB DEFAULT '{}', -- Store XP, level, streak count, etc.
    visibility VARCHAR(20) DEFAULT 'public' CHECK (visibility IN ('public', 'friends', 'groups', 'private')),
    share_to_groups UUID[] DEFAULT '{}', -- Array of group IDs
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Achievement Likes
CREATE TABLE IF NOT EXISTS achievement_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shared_achievement_id UUID NOT NULL REFERENCES shared_achievements(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(shared_achievement_id, user_id)
);

-- Achievement Comments
CREATE TABLE IF NOT EXISTS achievement_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shared_achievement_id UUID NOT NULL REFERENCES shared_achievements(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    reply_to_id UUID REFERENCES achievement_comments(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. COMMUNITY FLASHCARD DECKS
-- =====================================================

-- Public Flashcard Decks
CREATE TABLE IF NOT EXISTS community_decks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    tags TEXT[] DEFAULT '{}',
    cover_image_url TEXT,
    is_published BOOLEAN DEFAULT false,
    is_featured BOOLEAN DEFAULT false,
    cards_count INTEGER DEFAULT 0,
    downloads_count INTEGER DEFAULT 0,
    likes_count INTEGER DEFAULT 0,
    average_rating DECIMAL(3,2) DEFAULT 0,
    ratings_count INTEGER DEFAULT 0,
    difficulty VARCHAR(20) DEFAULT 'intermediate' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced', 'expert')),
    estimated_time_minutes INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Community Deck Cards
CREATE TABLE IF NOT EXISTS community_deck_cards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deck_id UUID NOT NULL REFERENCES community_decks(id) ON DELETE CASCADE,
    front_content TEXT NOT NULL,
    back_content TEXT NOT NULL,
    front_image_url TEXT,
    back_image_url TEXT,
    hint TEXT,
    explanation TEXT,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deck Downloads (when users save to their library)
CREATE TABLE IF NOT EXISTS deck_downloads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deck_id UUID NOT NULL REFERENCES community_decks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    downloaded_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(deck_id, user_id)
);

-- Deck Ratings & Reviews
CREATE TABLE IF NOT EXISTS deck_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deck_id UUID NOT NULL REFERENCES community_decks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    is_helpful_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(deck_id, user_id)
);

-- Deck Likes
CREATE TABLE IF NOT EXISTS deck_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deck_id UUID NOT NULL REFERENCES community_decks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(deck_id, user_id)
);

-- =====================================================
-- 5. STUDY ROOMS (Virtual Co-working)
-- =====================================================

-- Study Rooms
CREATE TABLE IF NOT EXISTS study_rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    host_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    room_type VARCHAR(30) DEFAULT 'public' CHECK (room_type IN ('public', 'private', 'group')),
    group_id UUID REFERENCES study_groups(id) ON DELETE CASCADE, -- If room_type = 'group'
    max_participants INTEGER DEFAULT 25,
    current_participants INTEGER DEFAULT 0,
    ambient_sound VARCHAR(50),
    background_theme VARCHAR(50) DEFAULT 'default',
    pomodoro_enabled BOOLEAN DEFAULT true,
    pomodoro_focus_minutes INTEGER DEFAULT 25,
    pomodoro_break_minutes INTEGER DEFAULT 5,
    is_active BOOLEAN DEFAULT true,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    total_focus_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Room Participants
CREATE TABLE IF NOT EXISTS room_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    left_at TIMESTAMPTZ,
    status VARCHAR(20) DEFAULT 'focusing' CHECK (status IN ('focusing', 'break', 'idle', 'away')),
    current_task TEXT,
    focus_minutes_in_room INTEGER DEFAULT 0,
    is_muted BOOLEAN DEFAULT false,
    is_camera_on BOOLEAN DEFAULT false,
    UNIQUE(room_id, user_id)
);

-- Room Chat Messages
CREATE TABLE IF NOT EXISTS room_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'system', 'achievement', 'milestone')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Room Pomodoro Sessions (Sync timer for all participants)
CREATE TABLE IF NOT EXISTS room_pomodoro_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES study_rooms(id) ON DELETE CASCADE,
    started_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    session_type VARCHAR(20) NOT NULL CHECK (session_type IN ('focus', 'short_break', 'long_break')),
    duration_minutes INTEGER NOT NULL,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ends_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN DEFAULT true,
    participants_count INTEGER DEFAULT 0
);

-- =====================================================
-- 6. USER PROFILES (Extended for Social)
-- =====================================================

-- Extended User Profiles for Social Features
CREATE TABLE IF NOT EXISTS user_social_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    display_name VARCHAR(100),
    bio TEXT,
    avatar_url TEXT,
    banner_url TEXT,
    location VARCHAR(100),
    timezone VARCHAR(50),
    social_links JSONB DEFAULT '{}', -- twitter, linkedin, github, etc.
    study_interests TEXT[] DEFAULT '{}',
    is_public BOOLEAN DEFAULT true,
    allow_partner_requests BOOLEAN DEFAULT true,
    allow_group_invites BOOLEAN DEFAULT true,
    show_in_leaderboards BOOLEAN DEFAULT true,
    show_activity_status BOOLEAN DEFAULT true,
    followers_count INTEGER DEFAULT 0,
    following_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Follows
CREATE TABLE IF NOT EXISTS user_follows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(follower_id, following_id)
);

-- =====================================================
-- INDEXES
-- =====================================================

-- Study Groups Indexes
CREATE INDEX IF NOT EXISTS idx_study_groups_owner ON study_groups(owner_id);
CREATE INDEX IF NOT EXISTS idx_study_groups_public ON study_groups(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_group_members_user ON group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_group ON group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_group ON group_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_created ON group_messages(created_at DESC);

-- Accountability Partners Indexes
CREATE INDEX IF NOT EXISTS idx_partner_requests_to ON partner_requests(to_user_id);
CREATE INDEX IF NOT EXISTS idx_partner_requests_from ON partner_requests(from_user_id);
CREATE INDEX IF NOT EXISTS idx_partners_user1 ON accountability_partners(user1_id);
CREATE INDEX IF NOT EXISTS idx_partners_user2 ON accountability_partners(user2_id);

-- Shared Achievements Indexes
CREATE INDEX IF NOT EXISTS idx_shared_achievements_user ON shared_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_shared_achievements_created ON shared_achievements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shared_achievements_visibility ON shared_achievements(visibility);

-- Community Decks Indexes
CREATE INDEX IF NOT EXISTS idx_community_decks_creator ON community_decks(creator_id);
CREATE INDEX IF NOT EXISTS idx_community_decks_published ON community_decks(is_published) WHERE is_published = true;
CREATE INDEX IF NOT EXISTS idx_community_decks_category ON community_decks(category);
CREATE INDEX IF NOT EXISTS idx_community_decks_featured ON community_decks(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_community_decks_rating ON community_decks(average_rating DESC);

-- Study Rooms Indexes
CREATE INDEX IF NOT EXISTS idx_study_rooms_host ON study_rooms(host_id);
CREATE INDEX IF NOT EXISTS idx_study_rooms_active ON study_rooms(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_study_rooms_type ON study_rooms(room_type);
CREATE INDEX IF NOT EXISTS idx_room_participants_room ON room_participants(room_id);
CREATE INDEX IF NOT EXISTS idx_room_participants_user ON room_participants(user_id);

-- Social Profile Indexes
CREATE INDEX IF NOT EXISTS idx_user_social_profiles_user ON user_social_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id);

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE accountability_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_social_profiles ENABLE ROW LEVEL SECURITY;

-- Study Groups Policies
CREATE POLICY "Public groups are viewable by everyone" ON study_groups
    FOR SELECT USING (is_public = true);

CREATE POLICY "Users can view groups they are members of" ON study_groups
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM group_members WHERE group_id = study_groups.id AND user_id = auth.uid())
    );

CREATE POLICY "Users can create groups" ON study_groups
    FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their groups" ON study_groups
    FOR UPDATE USING (auth.uid() = owner_id);

-- Community Decks Policies
CREATE POLICY "Published decks are viewable by everyone" ON community_decks
    FOR SELECT USING (is_published = true);

CREATE POLICY "Creators can view their own decks" ON community_decks
    FOR SELECT USING (auth.uid() = creator_id);

CREATE POLICY "Users can create decks" ON community_decks
    FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update their decks" ON community_decks
    FOR UPDATE USING (auth.uid() = creator_id);

-- User Social Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone" ON user_social_profiles
    FOR SELECT USING (is_public = true);

CREATE POLICY "Users can view their own profile" ON user_social_profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON user_social_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON user_social_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function to update group member count
CREATE OR REPLACE FUNCTION update_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE study_groups SET updated_at = NOW() WHERE id = NEW.group_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE study_groups SET updated_at = NOW() WHERE id = OLD.group_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_group_member_count
    AFTER INSERT OR DELETE ON group_members
    FOR EACH ROW EXECUTE FUNCTION update_group_member_count();

-- Function to update deck stats
CREATE OR REPLACE FUNCTION update_deck_stats()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'community_deck_cards' THEN
        UPDATE community_decks 
        SET cards_count = (SELECT COUNT(*) FROM community_deck_cards WHERE deck_id = NEW.deck_id),
            updated_at = NOW()
        WHERE id = NEW.deck_id;
    ELSIF TG_TABLE_NAME = 'deck_downloads' THEN
        UPDATE community_decks 
        SET downloads_count = (SELECT COUNT(*) FROM deck_downloads WHERE deck_id = NEW.deck_id)
        WHERE id = NEW.deck_id;
    ELSIF TG_TABLE_NAME = 'deck_likes' THEN
        UPDATE community_decks 
        SET likes_count = (SELECT COUNT(*) FROM deck_likes WHERE deck_id = NEW.deck_id)
        WHERE id = NEW.deck_id;
    ELSIF TG_TABLE_NAME = 'deck_reviews' THEN
        UPDATE community_decks 
        SET average_rating = (SELECT AVG(rating) FROM deck_reviews WHERE deck_id = NEW.deck_id),
            ratings_count = (SELECT COUNT(*) FROM deck_reviews WHERE deck_id = NEW.deck_id)
        WHERE id = NEW.deck_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_deck_cards_count
    AFTER INSERT OR DELETE ON community_deck_cards
    FOR EACH ROW EXECUTE FUNCTION update_deck_stats();

CREATE TRIGGER trigger_update_deck_downloads
    AFTER INSERT ON deck_downloads
    FOR EACH ROW EXECUTE FUNCTION update_deck_stats();

CREATE TRIGGER trigger_update_deck_likes
    AFTER INSERT OR DELETE ON deck_likes
    FOR EACH ROW EXECUTE FUNCTION update_deck_stats();

CREATE TRIGGER trigger_update_deck_reviews
    AFTER INSERT OR UPDATE ON deck_reviews
    FOR EACH ROW EXECUTE FUNCTION update_deck_stats();

-- Function to update room participant count
CREATE OR REPLACE FUNCTION update_room_participant_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE study_rooms 
    SET current_participants = (
        SELECT COUNT(*) FROM room_participants 
        WHERE room_id = COALESCE(NEW.room_id, OLD.room_id) AND left_at IS NULL
    )
    WHERE id = COALESCE(NEW.room_id, OLD.room_id);
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_room_participants
    AFTER INSERT OR UPDATE OR DELETE ON room_participants
    FOR EACH ROW EXECUTE FUNCTION update_room_participant_count();

-- Function to update follower counts
CREATE OR REPLACE FUNCTION update_follower_counts()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE user_social_profiles SET followers_count = followers_count + 1 WHERE user_id = NEW.following_id;
        UPDATE user_social_profiles SET following_count = following_count + 1 WHERE user_id = NEW.follower_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE user_social_profiles SET followers_count = followers_count - 1 WHERE user_id = OLD.following_id;
        UPDATE user_social_profiles SET following_count = following_count - 1 WHERE user_id = OLD.follower_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_follower_counts
    AFTER INSERT OR DELETE ON user_follows
    FOR EACH ROW EXECUTE FUNCTION update_follower_counts();

-- Function to update achievement likes/comments count
CREATE OR REPLACE FUNCTION update_achievement_engagement()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'achievement_likes' THEN
        UPDATE shared_achievements 
        SET likes_count = (SELECT COUNT(*) FROM achievement_likes WHERE shared_achievement_id = COALESCE(NEW.shared_achievement_id, OLD.shared_achievement_id))
        WHERE id = COALESCE(NEW.shared_achievement_id, OLD.shared_achievement_id);
    ELSIF TG_TABLE_NAME = 'achievement_comments' THEN
        UPDATE shared_achievements 
        SET comments_count = (SELECT COUNT(*) FROM achievement_comments WHERE shared_achievement_id = COALESCE(NEW.shared_achievement_id, OLD.shared_achievement_id))
        WHERE id = COALESCE(NEW.shared_achievement_id, OLD.shared_achievement_id);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_achievement_likes
    AFTER INSERT OR DELETE ON achievement_likes
    FOR EACH ROW EXECUTE FUNCTION update_achievement_engagement();

CREATE TRIGGER trigger_update_achievement_comments
    AFTER INSERT OR DELETE ON achievement_comments
    FOR EACH ROW EXECUTE FUNCTION update_achievement_engagement();







