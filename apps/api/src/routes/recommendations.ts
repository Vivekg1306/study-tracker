import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

dotenv.config();

const router = Router();
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;
const model = genAI?.getGenerativeModel({ model: 'gemini-pro' });

// ========================================
// GET /api/recommendations - Get skill recommendations
// ========================================

router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data, error } = await supabase
      .from('skill_recommendations')
      .select('*')
      .eq('user_id', userId)
      .in('status', ['pending', 'in_progress'])
      .order('confidence_score', { ascending: false })
      .limit(5);

    if (error) throw error;

    res.json(data || []);
  } catch (error: any) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// POST /api/recommendations/generate - Generate recommendations
// ========================================

router.post('/generate', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user's completed skills
    const { data: skills } = await supabase
      .from('skills')
      .select(`
        id,
        title,
        topics (
          id,
          completed
        )
      `)
      .eq('user_id', userId);

    const completedSkills = skills
      ?.filter((s: any) => {
        const topics = s.topics || [];
        const completedCount = topics.filter((t: any) => t.completed).length;
        return topics.length > 0 && completedCount / topics.length > 0.8; // 80% complete
      })
      .map((s: any) => s.title) || [];

    if (completedSkills.length === 0) {
      return res.json({ message: 'Complete some skills first to get recommendations!' });
    }

    // Get skill relationships from database
    const { data: relationships } = await supabase
      .from('skill_relationships')
      .select('*')
      .in('from_skill', completedSkills)
      .eq('relationship_type', 'recommended_next')
      .order('strength', { ascending: false })
      .limit(3);

    const recommendations = [];

    for (const rel of relationships || []) {
      // Use Gemini to generate personalized reason
      let reason = rel.reason || 'Based on your completed skills';
      
      if (model) {
        try {
          const prompt = `User has completed: ${completedSkills.join(', ')}. 
Suggest why they should learn "${rel.to_skill}" next. 
Keep it to 1-2 sentences, motivational and specific.`;
          
          const result = await model.generateContent(prompt);
          const response = await result.response;
          reason = response.text().trim();
        } catch (error) {
          console.error('Gemini error:', error);
        }
      }

      recommendations.push({
        user_id: userId,
        skill_name: rel.to_skill,
        reason,
        confidence_score: rel.strength / 10,
        based_on_skills: completedSkills,
        status: 'pending',
      });
    }

    // Save recommendations
    if (recommendations.length > 0) {
      const { data, error } = await supabase
        .from('skill_recommendations')
        .upsert(recommendations, {
          onConflict: 'user_id,skill_name',
        })
        .select();

      if (error) throw error;

      res.json(data);
    } else {
      res.json({ message: 'No new recommendations at this time' });
    }
  } catch (error: any) {
    console.error('Generate recommendations error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// PUT /api/recommendations/:id/accept - Accept recommendation
// ========================================

router.put('/:id/accept', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Get recommendation
    const { data: rec } = await supabase
      .from('skill_recommendations')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (!rec) {
      return res.status(404).json({ error: 'Recommendation not found' });
    }

    // Create the skill
    const { data: skill, error: skillError } = await supabase
      .from('skills')
      .insert([
        {
          user_id: userId,
          title: rec.skill_name,
          description: `Recommended based on: ${rec.based_on_skills.join(', ')}`,
        },
      ])
      .select()
      .single();

    if (skillError) throw skillError;

    // Update recommendation status
    const { error: updateError } = await supabase
      .from('skill_recommendations')
      .update({ status: 'accepted' })
      .eq('id', id);

    if (updateError) throw updateError;

    res.json({ success: true, skill });
  } catch (error: any) {
    console.error('Accept recommendation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// PUT /api/recommendations/:id/dismiss - Dismiss recommendation
// ========================================

router.put('/:id/dismiss', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const { error } = await supabase
      .from('skill_recommendations')
      .update({ status: 'dismissed' })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;

    res.json({ success: true });
  } catch (error: any) {
    console.error('Dismiss recommendation error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

