import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';
import { randomBytes } from 'crypto';

export const socialRouter = Router();

// =====================================================
// STUDY GROUPS
// =====================================================

// Create a study group
socialRouter.post('/groups', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, isPublic = true, maxMembers = 50 } = req.body;
    
    // Generate unique invite code
    const inviteCode = randomBytes(6).toString('hex').toUpperCase();
    
    const { data: group, error } = await supabase
      .from('study_groups')
      .insert({
        name,
        description,
        owner_id: req.userId,
        is_public: isPublic,
        invite_code: inviteCode,
        max_members: maxMembers,
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    // Add owner as member
    await supabase.from('group_members').insert({
      group_id: group.id,
      user_id: req.userId,
      role: 'owner',
    });

    res.status(201).json(group);
  } catch (error: any) {
    throw error;
  }
});

// Get all public groups
socialRouter.get('/groups', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { search, limit = 20, offset = 0 } = req.query;
    
    let query = supabase
      .from('study_groups')
      .select(`
        *,
        member_count:group_members(count)
      `)
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Get user's groups
socialRouter.get('/groups/my', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data: memberships, error } = await supabase
      .from('group_members')
      .select(`
        role,
        joined_at,
        group:study_groups(*)
      `)
      .eq('user_id', req.userId);

    if (error) throw new AppError(error.message, 400);

    res.json(memberships || []);
  } catch (error) {
    throw error;
  }
});

// Get group details
socialRouter.get('/groups/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data: group, error } = await supabase
      .from('study_groups')
      .select(`
        *,
        members:group_members(
          user_id,
          role,
          joined_at
        )
      `)
      .eq('id', req.params.id)
      .single();

    if (error) throw new AppError('Group not found', 404);

    res.json(group);
  } catch (error) {
    throw error;
  }
});

// Join a group
socialRouter.post('/groups/:id/join', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { inviteCode } = req.body;
    
    // Get group
    const { data: group, error: groupError } = await supabase
      .from('study_groups')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (groupError || !group) throw new AppError('Group not found', 404);

    // Check if private and invite code matches
    if (!group.is_public && group.invite_code !== inviteCode) {
      throw new AppError('Invalid invite code', 403);
    }

    // Check if already a member
    const { data: existing } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', req.params.id)
      .eq('user_id', req.userId)
      .single();

    if (existing) throw new AppError('Already a member', 400);

    // Join group
    const { data: membership, error } = await supabase
      .from('group_members')
      .insert({
        group_id: req.params.id,
        user_id: req.userId,
        role: 'member',
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(membership);
  } catch (error) {
    throw error;
  }
});

// Leave a group
socialRouter.delete('/groups/:id/leave', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', req.params.id)
      .eq('user_id', req.userId)
      .neq('role', 'owner'); // Owners can't leave, they must delete

    if (error) throw new AppError(error.message, 400);

    res.status(204).send();
  } catch (error) {
    throw error;
  }
});

// Get group messages
socialRouter.get('/groups/:id/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 50, before } = req.query;
    
    let query = supabase
      .from('group_messages')
      .select(`
        *
      `)
      .eq('group_id', req.params.id)
      .order('created_at', { ascending: false })
      .limit(Number(limit));

    if (before) {
      query = query.lt('created_at', before);
    }

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 400);

    res.json(data?.reverse() || []);
  } catch (error) {
    throw error;
  }
});

// Send group message
socialRouter.post('/groups/:id/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { content, messageType = 'text', replyToId } = req.body;
    
    const { data, error } = await supabase
      .from('group_messages')
      .insert({
        group_id: req.params.id,
        user_id: req.userId,
        content,
        message_type: messageType,
        reply_to_id: replyToId,
      })
      .select(`
        *
      `)
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// Get group leaderboard
socialRouter.get('/groups/:id/leaderboard', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { period = 'weekly' } = req.query;
    
    const { data, error } = await supabase
      .from('group_leaderboard')
      .select(`
        *
      `)
      .eq('group_id', req.params.id)
      .eq('period_type', period)
      .order('total_minutes', { ascending: false })
      .limit(20);

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// =====================================================
// ACCOUNTABILITY PARTNERS
// =====================================================

// Send partner request
socialRouter.post('/partners/request', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { toUserId, message } = req.body;
    
    if (toUserId === req.userId) {
      throw new AppError("You can't partner with yourself", 400);
    }

    // Check if request already exists
    const { data: existing } = await supabase
      .from('partner_requests')
      .select('id')
      .or(`and(from_user_id.eq.${req.userId},to_user_id.eq.${toUserId}),and(from_user_id.eq.${toUserId},to_user_id.eq.${req.userId})`)
      .single();

    if (existing) throw new AppError('Request already exists', 400);

    const { data, error } = await supabase
      .from('partner_requests')
      .insert({
        from_user_id: req.userId,
        to_user_id: toUserId,
        message,
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// Get partner requests
socialRouter.get('/partners/requests', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('partner_requests')
      .select(`
        *
      `)
      .or(`to_user_id.eq.${req.userId},from_user_id.eq.${req.userId}`)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Respond to partner request
socialRouter.patch('/partners/requests/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body; // 'accepted' or 'rejected'
    
    const { data: request, error: fetchError } = await supabase
      .from('partner_requests')
      .select('*')
      .eq('id', req.params.id)
      .eq('to_user_id', req.userId)
      .single();

    if (fetchError || !request) throw new AppError('Request not found', 404);

    const { error: updateError } = await supabase
      .from('partner_requests')
      .update({ status, responded_at: new Date().toISOString() })
      .eq('id', req.params.id);

    if (updateError) throw new AppError(updateError.message, 400);

    // If accepted, create partnership
    if (status === 'accepted') {
      const { data: partnership, error: partnerError } = await supabase
        .from('accountability_partners')
        .insert({
          user1_id: request.from_user_id,
          user2_id: request.to_user_id,
        })
        .select()
        .single();

      if (partnerError) throw new AppError(partnerError.message, 400);
      
      res.json(partnership);
    } else {
      res.json({ status });
    }
  } catch (error) {
    throw error;
  }
});

// Get current partners
socialRouter.get('/partners', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('accountability_partners')
      .select(`
        *
      `)
      .or(`user1_id.eq.${req.userId},user2_id.eq.${req.userId}`)
      .eq('is_active', true);

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Partner check-in
socialRouter.post('/partners/:id/check-in', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { mood, goalsCompleted, goalsTotal, notes, studyMinutes } = req.body;
    
    const { data, error } = await supabase
      .from('partner_check_ins')
      .upsert({
        partnership_id: req.params.id,
        user_id: req.userId,
        check_in_date: new Date().toISOString().split('T')[0],
        mood,
        goals_completed: goalsCompleted,
        goals_total: goalsTotal,
        notes,
        study_minutes: studyMinutes,
      }, { onConflict: 'partnership_id,user_id,check_in_date' })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Get partner messages
socialRouter.get('/partners/:id/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 50 } = req.query;
    
    const { data, error } = await supabase
      .from('partner_messages')
      .select(`
        *
      `)
      .eq('partnership_id', req.params.id)
      .order('created_at', { ascending: false })
      .limit(Number(limit));

    if (error) throw new AppError(error.message, 400);

    // Mark as read
    await supabase
      .from('partner_messages')
      .update({ is_read: true })
      .eq('partnership_id', req.params.id)
      .neq('sender_id', req.userId);

    res.json(data?.reverse() || []);
  } catch (error) {
    throw error;
  }
});

// Send partner message
socialRouter.post('/partners/:id/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body;
    
    const { data, error } = await supabase
      .from('partner_messages')
      .insert({
        partnership_id: req.params.id,
        sender_id: req.userId,
        content,
      })
      .select(`
        *
      `)
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// =====================================================
// SHARED ACHIEVEMENTS
// =====================================================

// Share an achievement
socialRouter.post('/achievements/share', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { achievementId, shareType, title, description, metadata, visibility, shareToGroups } = req.body;
    
    const { data, error } = await supabase
      .from('shared_achievements')
      .insert({
        user_id: req.userId,
        achievement_id: achievementId,
        share_type: shareType,
        title,
        description,
        metadata,
        visibility,
        share_to_groups: shareToGroups,
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// Get achievement feed
socialRouter.get('/achievements/feed', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    
    // Get user's groups
    const { data: memberships } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', req.userId);

    const groupIds = memberships?.map(m => m.group_id) || [];

    const { data, error } = await supabase
      .from('shared_achievements')
      .select(`
        *,
        achievement:achievements(*)
      `)
      .or(`visibility.eq.public,user_id.eq.${req.userId}${groupIds.length > 0 ? `,share_to_groups.cs.{${groupIds.join(',')}}` : ''}`)
      .order('created_at', { ascending: false })
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Like an achievement
socialRouter.post('/achievements/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('achievement_likes')
      .insert({
        shared_achievement_id: req.params.id,
        user_id: req.userId,
      })
      .select()
      .single();

    if (error && error.code !== '23505') throw new AppError(error.message, 400);

    res.status(201).json({ liked: true });
  } catch (error) {
    throw error;
  }
});

// Unlike an achievement
socialRouter.delete('/achievements/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    await supabase
      .from('achievement_likes')
      .delete()
      .eq('shared_achievement_id', req.params.id)
      .eq('user_id', req.userId);

    res.json({ liked: false });
  } catch (error) {
    throw error;
  }
});

// Comment on an achievement
socialRouter.post('/achievements/:id/comments', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { content, replyToId } = req.body;
    
    const { data, error } = await supabase
      .from('achievement_comments')
      .insert({
        shared_achievement_id: req.params.id,
        user_id: req.userId,
        content,
        reply_to_id: replyToId,
      })
      .select(`
        *
      `)
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// Get comments for an achievement
socialRouter.get('/achievements/:id/comments', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('achievement_comments')
      .select(`
        *
      `)
      .eq('shared_achievement_id', req.params.id)
      .order('created_at', { ascending: true });

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// =====================================================
// USER PROFILES & FOLLOWS
// =====================================================

// Get or create social profile
socialRouter.get('/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    let { data, error } = await supabase
      .from('user_social_profiles')
      .select('*')
      .eq('user_id', req.userId)
      .single();

    if (!data) {
      // Create profile if doesn't exist
      const { data: newProfile, error: createError } = await supabase
        .from('user_social_profiles')
        .insert({ user_id: req.userId })
        .select()
        .single();

      if (createError) throw new AppError(createError.message, 400);
      data = newProfile;
    }

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Update social profile
socialRouter.patch('/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('user_social_profiles')
      .update({
        ...req.body,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', req.userId)
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Get user profile by ID
socialRouter.get('/profile/:userId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('user_social_profiles')
      .select('*')
      .eq('user_id', req.params.userId)
      .single();

    if (error) throw new AppError('Profile not found', 404);

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Follow a user
socialRouter.post('/follow/:userId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.params.userId === req.userId) {
      throw new AppError("You can't follow yourself", 400);
    }

    const { data, error } = await supabase
      .from('user_follows')
      .insert({
        follower_id: req.userId,
        following_id: req.params.userId,
      })
      .select()
      .single();

    if (error && error.code !== '23505') throw new AppError(error.message, 400);

    res.status(201).json({ following: true });
  } catch (error) {
    throw error;
  }
});

// Unfollow a user
socialRouter.delete('/follow/:userId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    await supabase
      .from('user_follows')
      .delete()
      .eq('follower_id', req.userId)
      .eq('following_id', req.params.userId);

    res.json({ following: false });
  } catch (error) {
    throw error;
  }
});

// Get followers
socialRouter.get('/followers/:userId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('user_follows')
      .select(`
        *
      `)
      .eq('following_id', req.params.userId);

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Get following
socialRouter.get('/following/:userId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('user_follows')
      .select(`
        *
      `)
      .eq('follower_id', req.params.userId);

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Search users
socialRouter.get('/users/search', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { query, limit = 20 } = req.query;
    
    if (!query) {
      res.json([]);
      return;
    }

    const { data, error } = await supabase
      .from('user_social_profiles')
      .select('*')
      .eq('is_public', true)
      .ilike('display_name', `%${query}%`)
      .limit(Number(limit));

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

export default socialRouter;







