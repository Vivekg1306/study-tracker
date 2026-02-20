import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '../lib/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Gemini AI
const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const model = genAI?.getGenerativeModel({ model: 'gemini-pro' });

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
}

interface UserContext {
  skills: Array<{
    title: string;
    progress: number;
    hours_spent: number;
  }>;
  recent_topics: string[];
  recent_notes: Array<{
    title: string;
    body: string;
  }>;
  weak_areas: string[];
}

// ========================================
// GET USER LEARNING CONTEXT
// ========================================

async function getUserLearningContext(userId: string): Promise<UserContext> {
  try {
    const { data, error } = await supabase.rpc('get_user_learning_context', {
      p_user_id: userId,
    });

    if (error) {
      console.error('Error getting user context:', error);
      return {
        skills: [],
        recent_topics: [],
        recent_notes: [],
        weak_areas: [],
      };
    }

    return data || {
      skills: [],
      recent_topics: [],
      recent_notes: [],
      weak_areas: [],
    };
  } catch (error) {
    console.error('Error in getUserLearningContext:', error);
    return {
      skills: [],
      recent_topics: [],
      recent_notes: [],
      weak_areas: [],
    };
  }
}

// ========================================
// CREATE CONVERSATION
// ========================================

export async function createConversation(
  userId: string,
  title: string = 'New Conversation'
): Promise<{ conversationId: string; error?: string }> {
  const { data, error } = await supabase
    .from('chat_conversations')
    .insert([
      {
        user_id: userId,
        title,
      },
    ])
    .select()
    .single();

  if (error) {
    return { conversationId: '', error: error.message };
  }

  return { conversationId: data.id };
}

// ========================================
// GET CONVERSATIONS
// ========================================

export async function getConversations(userId: string) {
  const { data, error } = await supabase
    .from('chat_conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(20);

  if (error) {
    throw error;
  }

  return data || [];
}

// ========================================
// GET CONVERSATION MESSAGES
// ========================================

export async function getConversationMessages(
  conversationId: string
): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    throw error;
  }

  return data || [];
}

// ========================================
// SEND MESSAGE & GET AI RESPONSE
// ========================================

export async function sendMessage(
  userId: string,
  conversationId: string,
  userMessage: string
): Promise<{ assistantMessage: string; error?: string }> {
  const startTime = Date.now();

  try {
    // 1. Save user message
    const { error: userMsgError } = await supabase
      .from('chat_messages')
      .insert([
        {
          conversation_id: conversationId,
          role: 'user',
          content: userMessage,
        },
      ]);

    if (userMsgError) {
      return {
        assistantMessage: '',
        error: 'Failed to save your message',
      };
    }

    // 2. Get user's learning context
    const context = await getUserLearningContext(userId);

    // 3. Get recent conversation history
    const messages = await getConversationMessages(conversationId);
    const recentMessages = messages.slice(-5); // Last 5 messages for context

    // 4. Build context-aware prompt
    const contextInfo = `
User's Learning Context:
- Active Skills: ${context.skills.map((s) => `${s.title} (${s.progress.toFixed(0)}% complete, ${s.hours_spent.toFixed(1)}h spent)`).join(', ') || 'None yet'}
- Recent Topics: ${context.recent_topics?.join(', ') || 'None'}
- Weak Areas: ${context.weak_areas?.join(', ') || 'None identified'}

Recent Notes:
${context.recent_notes?.map((n) => `- ${n.title}: ${n.body.substring(0, 100)}...`).join('\n') || 'No recent notes'}

Conversation History:
${recentMessages
  .map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${m.content}`)
  .join('\n')}

Current Question: ${userMessage}
`;

    const systemPrompt = `You are StudyMate AI, an intelligent learning assistant helping students master their subjects. 

Your role:
- Help explain concepts clearly and concisely
- Generate practice questions and quizzes
- Provide study strategies and tips
- Motivate and encourage learners
- Answer questions about their progress
- Suggest what to study next based on their context

Guidelines:
- Be friendly, encouraging, and supportive
- Keep responses concise (2-4 sentences unless detailed explanation needed)
- Use the user's learning context to personalize responses
- If asked to generate quiz, create 3-5 questions
- If asked to explain a concept, break it down into simple terms
- If student seems stuck, offer encouragement and alternative approaches

${contextInfo}`;

    // 5. Check if we have Gemini model
    if (!model) {
      return {
        assistantMessage: getFallbackResponse(userMessage, context),
      };
    }

    // 6. Get AI response from Gemini
    const result = await model.generateContent(systemPrompt);
    const response = await result.response;
    let aiResponse = response.text();

    // Clean up response
    aiResponse = aiResponse.trim();

    const responseTime = Date.now() - startTime;

    // 7. Save assistant message
    const { error: assistantMsgError } = await supabase
      .from('chat_messages')
      .insert([
        {
          conversation_id: conversationId,
          role: 'assistant',
          content: aiResponse,
          context_used: context,
          tokens_used: Math.ceil((systemPrompt.length + aiResponse.length) / 4),
        },
      ]);

    if (assistantMsgError) {
      console.error('Failed to save assistant message:', assistantMsgError);
    }

    // 8. Log AI usage
    await supabase.from('ai_usage_log').insert([
      {
        user_id: userId,
        feature: 'chat',
        model: 'gemini-pro',
        prompt_tokens: Math.ceil(systemPrompt.length / 4),
        completion_tokens: Math.ceil(aiResponse.length / 4),
        total_tokens: Math.ceil((systemPrompt.length + aiResponse.length) / 4),
        cost_usd: 0, // Gemini is FREE!
        response_time_ms: responseTime,
      },
    ]);

    // 9. Update conversation title if it's the first message
    if (recentMessages.length === 0) {
      const title = userMessage.substring(0, 50);
      await supabase
        .from('chat_conversations')
        .update({ title, updated_at: new Date().toISOString() })
        .eq('id', conversationId);
    } else {
      // Update conversation's updated_at
      await supabase
        .from('chat_conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
    }

    return { assistantMessage: aiResponse };
  } catch (error: any) {
    console.error('Chat error:', error);
    return {
      assistantMessage: getFallbackResponse(userMessage, await getUserLearningContext(userId)),
      error: 'AI service temporarily unavailable',
    };
  }
}

// ========================================
// FALLBACK RESPONSES (When Gemini unavailable)
// ========================================

function getFallbackResponse(message: string, context: UserContext): string {
  const lowerMsg = message.toLowerCase();

  // Check for specific intents
  if (lowerMsg.includes('quiz') || lowerMsg.includes('test me') || lowerMsg.includes('practice')) {
    if (context.recent_topics && context.recent_topics.length > 0) {
      return `I'd love to create a quiz for you! Based on your recent studies, I can create questions about: ${context.recent_topics.slice(0, 3).join(', ')}. Go to any skill page and click "Generate Quiz" for AI-powered questions!`;
    }
    return "I can help you with quizzes! Go to any skill page and click 'Generate Quiz' to get personalized practice questions.";
  }

  if (lowerMsg.includes('what should i study') || lowerMsg.includes('what next')) {
    if (context.weak_areas && context.weak_areas.length > 0) {
      return `Based on your quiz performance, I recommend reviewing: ${context.weak_areas.slice(0, 2).join(' and ')}. These topics need a bit more practice!`;
    }
    if (context.recent_topics && context.recent_topics.length > 0) {
      return `Great question! You've been working on ${context.recent_topics[0]}. I suggest continuing with related concepts or trying some practice problems!`;
    }
    return "Start by picking a skill you're interested in, then work through the topics one by one. Consistency is key!";
  }

  if (lowerMsg.includes('progress') || lowerMsg.includes('how am i doing')) {
    if (context.skills && context.skills.length > 0) {
      const totalProgress =
        context.skills.reduce((sum, s) => sum + s.progress, 0) / context.skills.length;
      const totalHours = context.skills.reduce((sum, s) => sum + s.hours_spent, 0);
      return `You're doing great! You've completed ${totalProgress.toFixed(0)}% on average across your skills, with ${totalHours.toFixed(1)} total hours of study time. Keep it up!`;
    }
    return "You're just getting started! Create a skill and start tracking your learning journey.";
  }

  if (lowerMsg.includes('explain') || lowerMsg.includes('what is') || lowerMsg.includes('how does')) {
    return "I'd love to explain that! For detailed AI-powered explanations, try creating a note and using the 'AI Summarize' feature, or check out the Learning Plans for structured content.";
  }

  if (lowerMsg.includes('motivat') || lowerMsg.includes('stuck') || lowerMsg.includes('hard')) {
    return "Learning can be challenging, but you're doing great by being here! Remember: every expert was once a beginner. Take breaks when needed, review fundamentals, and celebrate small wins. You've got this! 💪";
  }

  // General fallback
  return "I'm here to help you learn! Ask me about quizzes, study suggestions, your progress, or any topic you're working on. You can also ask me to explain concepts or generate practice questions!";
}

// ========================================
// DELETE CONVERSATION
// ========================================

export async function deleteConversation(
  userId: string,
  conversationId: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from('chat_conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

