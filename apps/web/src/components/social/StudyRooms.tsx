import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface StudyRoom {
  id: string;
  name: string;
  description?: string;
  host_id: string;
  room_type: 'public' | 'private' | 'group';
  max_participants: number;
  current_participants: number;
  ambient_sound?: string;
  background_theme: string;
  pomodoro_enabled: boolean;
  pomodoro_focus_minutes: number;
  pomodoro_break_minutes: number;
  is_active: boolean;
  started_at: string;
  host?: { id: string; raw_user_meta_data?: { name?: string } };
  participants?: Array<{
    user_id: string;
    status: string;
    current_task?: string;
    user?: { id: string; raw_user_meta_data?: { name?: string } };
  }>;
  activeSession?: {
    id: string;
    session_type: string;
    duration_minutes: number;
    ends_at: string;
    is_active: boolean;
  };
}

export default function StudyRooms() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeRoom, setActiveRoom] = useState<StudyRoom | null>(null);
  const [currentTask, setCurrentTask] = useState('');
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ['study-rooms'],
    queryFn: () => api.getActiveStudyRooms(),
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  const { data: roomDetails, refetch: refetchRoom } = useQuery({
    queryKey: ['study-room', activeRoom?.id],
    queryFn: () => activeRoom ? api.getStudyRoomDetails(activeRoom.id) : null,
    enabled: !!activeRoom,
    refetchInterval: 5000,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['room-messages', activeRoom?.id],
    queryFn: () => activeRoom ? api.getRoomMessages(activeRoom.id) : [],
    enabled: !!activeRoom,
    refetchInterval: 3000,
  });

  const createRoomMutation = useMutation({
    mutationFn: api.createStudyRoom,
    onSuccess: (room) => {
      queryClient.invalidateQueries({ queryKey: ['study-rooms'] });
      setActiveRoom(room);
      setShowCreateModal(false);
    },
  });

  const joinRoomMutation = useMutation({
    mutationFn: ({ roomId, task }: { roomId: string; task?: string }) =>
      api.joinStudyRoom(roomId, task),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['study-rooms'] });
      refetchRoom();
    },
  });

  const leaveRoomMutation = useMutation({
    mutationFn: (roomId: string) => api.leaveStudyRoom(roomId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['study-rooms'] });
      setActiveRoom(null);
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: ({ roomId, content }: { roomId: string; content: string }) =>
      api.sendRoomMessage(roomId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['room-messages', activeRoom?.id] });
      setMessage('');
    },
  });

  const startPomodoroMutation = useMutation({
    mutationFn: ({ roomId, type }: { roomId: string; type: 'focus' | 'short_break' | 'long_break' }) =>
      api.startRoomPomodoro(roomId, type),
    onSuccess: () => {
      refetchRoom();
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ roomId, status }: { roomId: string; status: string }) =>
      api.updateRoomStatus(roomId, { status: status as any }),
    onSuccess: () => {
      refetchRoom();
    },
  });

  const [newRoom, setNewRoom] = useState({
    name: '',
    description: '',
    roomType: 'public' as const,
    maxParticipants: 25,
    ambientSound: '',
    pomodoroEnabled: true,
    pomodoroFocusMinutes: 25,
    pomodoroBreakMinutes: 5,
  });

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    createRoomMutation.mutate(newRoom);
  };

  const handleJoinRoom = (room: StudyRoom) => {
    setActiveRoom(room);
    joinRoomMutation.mutate({ roomId: room.id, task: currentTask });
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && activeRoom) {
      sendMessageMutation.mutate({ roomId: activeRoom.id, content: message });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'focusing': return 'bg-green-500';
      case 'break': return 'bg-blue-500';
      case 'idle': return 'bg-yellow-500';
      case 'away': return 'bg-gray-500';
      default: return 'bg-surface-500';
    }
  };

  const formatTimeLeft = (endsAt: string) => {
    const diff = new Date(endsAt).getTime() - Date.now();
    if (diff <= 0) return '0:00';
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (roomDetails?.activeSession?.is_active) {
      const timer = setInterval(() => {
        setTimeLeft(formatTimeLeft(roomDetails.activeSession.ends_at));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [roomDetails?.activeSession]);

  const ambientSounds = [
    { id: '', label: 'None', icon: '🔇' },
    { id: 'rain', label: 'Rain', icon: '🌧️' },
    { id: 'forest', label: 'Forest', icon: '🌲' },
    { id: 'ocean', label: 'Ocean', icon: '🌊' },
    { id: 'cafe', label: 'Café', icon: '☕' },
    { id: 'fireplace', label: 'Fireplace', icon: '🔥' },
  ];

  // Active Room View
  if (activeRoom) {
    const room = roomDetails || activeRoom;
    const session = room.activeSession;

    return (
      <div className="min-h-[500px] flex flex-col">
        {/* Room Header */}
        <div className="flex items-center justify-between mb-4 p-4 bg-white dark:bg-surface-800 rounded-xl shadow">
          <div>
            <h2 className="text-xl font-bold text-surface-900 dark:text-white">{room.name}</h2>
            <p className="text-sm text-surface-500">
              Hosted by {room.host?.raw_user_meta_data?.name || 'Unknown'} · {room.current_participants} participants
            </p>
          </div>
          <button
            onClick={() => leaveRoomMutation.mutate(room.id)}
            className="btn btn-secondary"
          >
            Leave Room
          </button>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-0">
          {/* Main Area */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            {/* Timer */}
            {room.pomodoro_enabled && (
              <div className="card bg-gradient-to-r from-primary-500 to-purple-500 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/70 text-sm mb-1">
                      {session?.is_active 
                        ? session.session_type === 'focus' ? '🎯 Focus Time' : '☕ Break Time'
                        : 'Ready to start?'}
                    </p>
                    <div className="text-5xl font-bold font-mono">
                      {session?.is_active ? timeLeft : `${room.pomodoro_focus_minutes}:00`}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {!session?.is_active ? (
                      <>
                        <button
                          onClick={() => startPomodoroMutation.mutate({ roomId: room.id, type: 'focus' })}
                          className="btn bg-white/20 hover:bg-white/30 text-white"
                        >
                          Start Focus
                        </button>
                        <button
                          onClick={() => startPomodoroMutation.mutate({ roomId: room.id, type: 'short_break' })}
                          className="btn bg-white/20 hover:bg-white/30 text-white"
                        >
                          Start Break
                        </button>
                      </>
                    ) : (
                      <div className="text-white/70">
                        Session in progress...
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Participants Grid */}
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {room.participants?.map((participant) => (
                  <div key={participant.user_id} className="card text-center">
                    <div className="relative inline-block mb-2">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-2xl font-bold mx-auto">
                        {participant.user?.raw_user_meta_data?.name?.charAt(0) || '?'}
                      </div>
                      <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white dark:border-surface-800 ${getStatusColor(participant.status)}`} />
                    </div>
                    <p className="font-medium text-surface-900 dark:text-white text-sm">
                      {participant.user?.raw_user_meta_data?.name || 'User'}
                    </p>
                    {participant.current_task && (
                      <p className="text-xs text-surface-500 mt-1 line-clamp-1">
                        📝 {participant.current_task}
                      </p>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full mt-2 inline-block ${
                      participant.status === 'focusing' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      participant.status === 'break' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                      'bg-surface-100 text-surface-600 dark:bg-surface-700 dark:text-surface-400'
                    }`}>
                      {participant.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chat Sidebar */}
          <div className="lg:col-span-1 card flex flex-col min-h-0">
            <h3 className="font-semibold text-surface-900 dark:text-white mb-3">Chat</h3>
            <div className="flex-1 overflow-y-auto space-y-2 mb-4 min-h-0">
              {messages.length > 0 ? (
                messages.map((msg: any) => (
                  <div key={msg.id} className={`text-sm ${msg.message_type === 'system' ? 'text-center text-surface-500 italic' : ''}`}>
                    {msg.message_type !== 'system' && (
                      <span className="font-medium text-primary-500">
                        {msg.user?.raw_user_meta_data?.name || 'User'}:
                      </span>
                    )}{' '}
                    <span className="text-surface-700 dark:text-surface-300">{msg.content}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-surface-500 text-center">No messages yet</p>
              )}
            </div>
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message..."
                className="input flex-1 text-sm"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Send
              </button>
            </form>
          </div>
        </div>

        {/* Status Bar */}
        <div className="mt-4 p-4 bg-white dark:bg-surface-800 rounded-xl shadow flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm text-surface-500">Your status:</span>
            {['focusing', 'break', 'away'].map((status) => (
              <button
                key={status}
                onClick={() => updateStatusMutation.mutate({ roomId: room.id, status })}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  roomDetails?.participants?.find((p: any) => p.user_id === room.host_id)?.status === status
                    ? 'bg-primary-500 text-white'
                    : 'bg-surface-100 text-surface-600 dark:bg-surface-700 dark:text-surface-400'
                }`}
              >
                {status === 'focusing' ? '🎯' : status === 'break' ? '☕' : '👋'} {status}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={currentTask}
              onChange={(e) => setCurrentTask(e.target.value)}
              placeholder="What are you working on?"
              className="input text-sm w-64"
            />
          </div>
        </div>
      </div>
    );
  }

  // Room List View
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-surface-900 dark:text-white">Virtual Study Rooms</h2>
          <p className="text-surface-600 dark:text-surface-400">
            Join a room to study with others in real-time
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create Room
        </button>
      </div>

      {/* Room Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-40 bg-surface-200 dark:bg-surface-700 rounded-lg" />
            </div>
          ))}
        </div>
      ) : rooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room: StudyRoom) => (
            <div key={room.id} className="card hover:shadow-lg transition-all">
              {/* Room Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white">
                    🎧
                  </div>
                  <div>
                    <h3 className="font-semibold text-surface-900 dark:text-white">{room.name}</h3>
                    <p className="text-xs text-surface-500">by {room.host?.raw_user_meta_data?.name || 'Unknown'}</p>
                  </div>
                </div>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  🟢 Live
                </span>
              </div>

              {room.description && (
                <p className="text-sm text-surface-600 dark:text-surface-400 mb-3 line-clamp-2">
                  {room.description}
                </p>
              )}

              {/* Participants */}
              <div className="flex items-center gap-2 mb-4">
                <div className="flex -space-x-2">
                  {room.participants?.slice(0, 5).map((p, i) => (
                    <div
                      key={p.user_id}
                      className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold border-2 border-white dark:border-surface-800"
                    >
                      {p.user?.raw_user_meta_data?.name?.charAt(0) || '?'}
                    </div>
                  ))}
                  {room.current_participants > 5 && (
                    <div className="w-8 h-8 rounded-full bg-surface-300 dark:bg-surface-600 flex items-center justify-center text-xs font-medium border-2 border-white dark:border-surface-800">
                      +{room.current_participants - 5}
                    </div>
                  )}
                </div>
                <span className="text-sm text-surface-500">
                  {room.current_participants} / {room.max_participants}
                </span>
              </div>

              {/* Features */}
              <div className="flex items-center gap-3 mb-4 text-sm text-surface-500">
                {room.pomodoro_enabled && (
                  <span className="flex items-center gap-1">
                    ⏱️ {room.pomodoro_focus_minutes}m focus
                  </span>
                )}
                {room.ambient_sound && (
                  <span className="flex items-center gap-1">
                    🎵 {room.ambient_sound}
                  </span>
                )}
              </div>

              <button
                onClick={() => handleJoinRoom(room)}
                disabled={room.current_participants >= room.max_participants}
                className="btn btn-primary w-full"
              >
                {room.current_participants >= room.max_participants ? 'Room Full' : 'Join Room'}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <div className="text-6xl mb-4">🎧</div>
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-2">
            No Active Rooms
          </h3>
          <p className="text-surface-600 dark:text-surface-400 mb-4">
            Be the first to create a study room and invite others to join!
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            Create a Room
          </button>
        </div>
      )}

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-6 w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Create Study Room</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-surface-500 hover:text-surface-700"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Room Name
                </label>
                <input
                  type="text"
                  value={newRoom.name}
                  onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })}
                  placeholder="e.g., Late Night Coders"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Description
                </label>
                <textarea
                  value={newRoom.description}
                  onChange={(e) => setNewRoom({ ...newRoom, description: e.target.value })}
                  placeholder="What will you be studying?"
                  className="input min-h-[80px]"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Max Participants
                  </label>
                  <input
                    type="number"
                    value={newRoom.maxParticipants}
                    onChange={(e) => setNewRoom({ ...newRoom, maxParticipants: parseInt(e.target.value) || 25 })}
                    min={2}
                    max={100}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Ambient Sound
                  </label>
                  <select
                    value={newRoom.ambientSound}
                    onChange={(e) => setNewRoom({ ...newRoom, ambientSound: e.target.value })}
                    className="input"
                  >
                    {ambientSounds.map((sound) => (
                      <option key={sound.id} value={sound.id}>
                        {sound.icon} {sound.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-surface-700 dark:text-surface-300">
                  Enable Pomodoro Timer
                </label>
                <button
                  type="button"
                  onClick={() => setNewRoom({ ...newRoom, pomodoroEnabled: !newRoom.pomodoroEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    newRoom.pomodoroEnabled ? 'bg-primary-500' : 'bg-surface-300 dark:bg-surface-600'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    newRoom.pomodoroEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              {newRoom.pomodoroEnabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                      Focus Duration (min)
                    </label>
                    <input
                      type="number"
                      value={newRoom.pomodoroFocusMinutes}
                      onChange={(e) => setNewRoom({ ...newRoom, pomodoroFocusMinutes: parseInt(e.target.value) || 25 })}
                      min={5}
                      max={120}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                      Break Duration (min)
                    </label>
                    <input
                      type="number"
                      value={newRoom.pomodoroBreakMinutes}
                      onChange={(e) => setNewRoom({ ...newRoom, pomodoroBreakMinutes: parseInt(e.target.value) || 5 })}
                      min={1}
                      max={30}
                      className="input"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createRoomMutation.isPending || !newRoom.name}
                  className="btn btn-primary flex-1"
                >
                  {createRoomMutation.isPending ? 'Creating...' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

