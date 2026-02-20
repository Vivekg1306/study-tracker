import { Router, Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import * as chatService from '../services/chatService.js';

const router = Router();

// ========================================
// POST /api/chat/conversations - Create conversation
// ========================================

router.post('/conversations', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { title } = req.body;

    const result = await chatService.createConversation(userId, title);

    if (result.error) {
      return res.status(500).json({ error: result.error });
    }

    res.json({ conversationId: result.conversationId });
  } catch (error: any) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// GET /api/chat/conversations - Get all conversations
// ========================================

router.get('/conversations', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const conversations = await chatService.getConversations(userId);
    res.json(conversations);
  } catch (error: any) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// GET /api/chat/conversations/:id/messages - Get messages
// ========================================

router.get('/conversations/:id/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const messages = await chatService.getConversationMessages(id);
    res.json(messages);
  } catch (error: any) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// POST /api/chat/send - Send message
// ========================================

router.post('/send', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { conversationId, message } = req.body;

    if (!conversationId || !message) {
      return res.status(400).json({ error: 'conversationId and message are required' });
    }

    const result = await chatService.sendMessage(userId, conversationId, message);

    if (result.error) {
      return res.status(500).json({
        message: result.assistantMessage,
        error: result.error,
      });
    }

    res.json({ message: result.assistantMessage });
  } catch (error: any) {
    console.error('Send message error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// DELETE /api/chat/conversations/:id - Delete conversation
// ========================================

router.delete('/conversations/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const result = await chatService.deleteConversation(userId, id);

    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete conversation error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

