import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const studyRoomsRouter = Router();

// Get active public rooms
studyRoomsRouter.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    
    const { data, error } = await supabase
      .from('study_rooms')
      .select(`
        *,
        participants:room_participants(
          user_id,
          status
        )
      `)
      .eq('is_active', true)
      .eq('room_type', 'public')
      .order('current_participants', { ascending: false })
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (error) throw new AppError(error.message, 400);

    res.json(data || []);
  } catch (error) {
    throw error;
  }
});

// Get room details
studyRoomsRouter.get('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data: room, error } = await supabase
      .from('study_rooms')
      .select(`
        *,
        participants:room_participants(*),
        current_session:room_pomodoro_sessions(*)
      `)
      .eq('id', req.params.id)
      .single();

    if (error) throw new AppError('Room not found', 404);

    // Get active session if any
    const { data: activeSession } = await supabase
      .from('room_pomodoro_sessions')
      .select('*')
      .eq('room_id', req.params.id)
      .eq('is_active', true)
      .single();

    res.json({
      ...room,
      activeSession,
    });
  } catch (error) {
    throw error;
  }
});

// Create a study room
studyRoomsRouter.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      description,
      roomType = 'public',
      groupId,
      maxParticipants = 25,
      ambientSound,
      backgroundTheme = 'default',
      pomodoroEnabled = true,
      pomodoroFocusMinutes = 25,
      pomodoroBreakMinutes = 5,
    } = req.body;
    
    const { data: room, error } = await supabase
      .from('study_rooms')
      .insert({
        name,
        description,
        host_id: req.userId,
        room_type: roomType,
        group_id: groupId,
        max_participants: maxParticipants,
        ambient_sound: ambientSound,
        background_theme: backgroundTheme,
        pomodoro_enabled: pomodoroEnabled,
        pomodoro_focus_minutes: pomodoroFocusMinutes,
        pomodoro_break_minutes: pomodoroBreakMinutes,
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    // Host automatically joins
    await supabase.from('room_participants').insert({
      room_id: room.id,
      user_id: req.userId,
      status: 'focusing',
    });

    res.status(201).json(room);
  } catch (error) {
    throw error;
  }
});

// Join a room
studyRoomsRouter.post('/:id/join', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { currentTask } = req.body;
    
    // Check if room exists and has space
    const { data: room, error: roomError } = await supabase
      .from('study_rooms')
      .select('*')
      .eq('id', req.params.id)
      .eq('is_active', true)
      .single();

    if (roomError || !room) throw new AppError('Room not found', 404);

    if (room.current_participants >= room.max_participants) {
      throw new AppError('Room is full', 400);
    }

    // Check if already in room
    const { data: existing } = await supabase
      .from('room_participants')
      .select('id')
      .eq('room_id', req.params.id)
      .eq('user_id', req.userId)
      .is('left_at', null)
      .single();

    if (existing) {
      // Update existing participation
      const { data, error } = await supabase
        .from('room_participants')
        .update({
          status: 'focusing',
          current_task: currentTask,
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw new AppError(error.message, 400);
      res.json(data);
      return;
    }

    // Join room
    const { data, error } = await supabase
      .from('room_participants')
      .insert({
        room_id: req.params.id,
        user_id: req.userId,
        status: 'focusing',
        current_task: currentTask,
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    // Send system message
    await supabase.from('room_messages').insert({
      room_id: req.params.id,
      user_id: req.userId,
      content: 'joined the room',
      message_type: 'system',
    });

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// Leave a room
studyRoomsRouter.post('/:id/leave', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('room_participants')
      .update({
        left_at: new Date().toISOString(),
        status: 'idle',
      })
      .eq('room_id', req.params.id)
      .eq('user_id', req.userId)
      .is('left_at', null)
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    // Send system message
    await supabase.from('room_messages').insert({
      room_id: req.params.id,
      user_id: req.userId,
      content: 'left the room',
      message_type: 'system',
    });

    // If host leaves, end the room
    const { data: room } = await supabase
      .from('study_rooms')
      .select('host_id')
      .eq('id', req.params.id)
      .single();

    if (room?.host_id === req.userId) {
      await supabase
        .from('study_rooms')
        .update({
          is_active: false,
          ended_at: new Date().toISOString(),
        })
        .eq('id', req.params.id);
    }

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Update participant status
studyRoomsRouter.patch('/:id/status', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { status, currentTask, isMuted, isCameraOn } = req.body;
    
    const updateData: any = {};
    if (status) updateData.status = status;
    if (currentTask !== undefined) updateData.current_task = currentTask;
    if (isMuted !== undefined) updateData.is_muted = isMuted;
    if (isCameraOn !== undefined) updateData.is_camera_on = isCameraOn;

    const { data, error } = await supabase
      .from('room_participants')
      .update(updateData)
      .eq('room_id', req.params.id)
      .eq('user_id', req.userId)
      .is('left_at', null)
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Get room messages
studyRoomsRouter.get('/:id/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 50, before } = req.query;
    
    let query = supabase
      .from('room_messages')
      .select('*')
      .eq('room_id', req.params.id)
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

// Send room message
studyRoomsRouter.post('/:id/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { content, messageType = 'text' } = req.body;
    
    const { data, error } = await supabase
      .from('room_messages')
      .insert({
        room_id: req.params.id,
        user_id: req.userId,
        content,
        message_type: messageType,
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400);

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// Start pomodoro session for room
studyRoomsRouter.post('/:id/pomodoro/start', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { sessionType = 'focus' } = req.body;
    
    // Get room settings
    const { data: room } = await supabase
      .from('study_rooms')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (!room) throw new AppError('Room not found', 404);
    if (!room.pomodoro_enabled) throw new AppError('Pomodoro not enabled for this room', 400);

    // End any active session
    await supabase
      .from('room_pomodoro_sessions')
      .update({ is_active: false })
      .eq('room_id', req.params.id)
      .eq('is_active', true);

    const durationMinutes = sessionType === 'focus' 
      ? room.pomodoro_focus_minutes 
      : sessionType === 'short_break' 
        ? room.pomodoro_break_minutes 
        : 15; // long break

    const endsAt = new Date(Date.now() + durationMinutes * 60 * 1000);

    const { data, error } = await supabase
      .from('room_pomodoro_sessions')
      .insert({
        room_id: req.params.id,
        started_by: req.userId,
        session_type: sessionType,
        duration_minutes: durationMinutes,
        ends_at: endsAt.toISOString(),
        participants_count: room.current_participants,
      })
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    // Send system message
    const sessionName = sessionType === 'focus' ? 'Focus' : sessionType === 'short_break' ? 'Short Break' : 'Long Break';
    await supabase.from('room_messages').insert({
      room_id: req.params.id,
      user_id: req.userId,
      content: `started a ${durationMinutes}-minute ${sessionName} session`,
      message_type: 'system',
    });

    res.status(201).json(data);
  } catch (error) {
    throw error;
  }
});

// End pomodoro session
studyRoomsRouter.post('/:id/pomodoro/end', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data, error } = await supabase
      .from('room_pomodoro_sessions')
      .update({ is_active: false })
      .eq('room_id', req.params.id)
      .eq('is_active', true)
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    // Update room total focus time if it was a focus session
    if (data?.session_type === 'focus') {
      await supabase
        .from('study_rooms')
        .update({
          total_focus_minutes: supabase.rpc('increment_focus_minutes', {
            room_id: req.params.id,
            minutes: data.duration_minutes,
          }),
        })
        .eq('id', req.params.id);
    }

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// End room (host only)
studyRoomsRouter.post('/:id/end', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    // Verify host
    const { data: room } = await supabase
      .from('study_rooms')
      .select('host_id')
      .eq('id', req.params.id)
      .single();

    if (!room || room.host_id !== req.userId) {
      throw new AppError('Only the host can end the room', 403);
    }

    const { data, error } = await supabase
      .from('study_rooms')
      .update({
        is_active: false,
        ended_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw new AppError(error.message, 400);

    // Send system message
    await supabase.from('room_messages').insert({
      room_id: req.params.id,
      user_id: req.userId,
      content: 'ended the study session. Great work everyone! 🎉',
      message_type: 'system',
    });

    res.json(data);
  } catch (error) {
    throw error;
  }
});

// Get room stats
studyRoomsRouter.get('/:id/stats', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { data: room, error } = await supabase
      .from('study_rooms')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) throw new AppError('Room not found', 404);

    // Get participant stats
    const { data: participants } = await supabase
      .from('room_participants')
      .select('focus_minutes_in_room')
      .eq('room_id', req.params.id);

    const totalParticipantMinutes = participants?.reduce((sum, p) => sum + (p.focus_minutes_in_room || 0), 0) || 0;

    res.json({
      totalFocusMinutes: room.total_focus_minutes,
      totalParticipantMinutes,
      peakParticipants: room.max_participants,
      currentParticipants: room.current_participants,
      duration: room.ended_at 
        ? Math.floor((new Date(room.ended_at).getTime() - new Date(room.started_at).getTime()) / 60000)
        : Math.floor((Date.now() - new Date(room.started_at).getTime()) / 60000),
    });
  } catch (error) {
    throw error;
  }
});

export default studyRoomsRouter;







