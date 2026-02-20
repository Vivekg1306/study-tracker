import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateQuiz, saveQuiz, submitQuizAttempt } from '../services/quizService.js';

export const quizzesRouter = Router();

const submitQuizSchema = z.object({
  answers: z.array(z.number()),
});

// POST /api/quizzes/generate - Generate quiz for a skill or topic
quizzesRouter.post(
  '/generate',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { skillId, topicId, numQuestions = 5 } = req.body;

      if (!skillId && !topicId) {
        res.status(400).json({ error: 'Either skillId or topicId is required' });
        return;
      }

      let targetTopicId = topicId;
      let skillTitle = '';

      // If skillId is provided, get a topic from that skill
      if (skillId && !topicId) {
        // Verify skill ownership
        const { data: skill, error: skillError } = await supabase
          .from('skills')
          .select('id, title, user_id')
          .eq('id', skillId)
          .single();

        if (skillError || !skill || skill.user_id !== req.userId) {
          res.status(404).json({ error: 'Skill not found' });
          return;
        }

        skillTitle = skill.title;

        // Get completed topics from this skill
        const { data: topics } = await supabase
          .from('topics')
          .select('id, title, roadmaps!inner(skill_id)')
          .eq('roadmaps.skill_id', skillId)
          .not('completed_at', 'is', null)
          .limit(10);

        // If no completed topics, get any topics
        if (!topics || topics.length === 0) {
          const { data: allTopics } = await supabase
            .from('topics')
            .select('id, title, roadmaps!inner(skill_id)')
            .eq('roadmaps.skill_id', skillId)
            .limit(10);
          
          if (!allTopics || allTopics.length === 0) {
            res.status(404).json({ error: 'No topics found for this skill' });
            return;
          }
          
          // Pick a random topic
          targetTopicId = allTopics[Math.floor(Math.random() * allTopics.length)].id;
        } else {
          // Pick a random completed topic
          targetTopicId = topics[Math.floor(Math.random() * topics.length)].id;
        }
      } else if (topicId) {
        // Verify topic ownership
        const { data: topic, error: topicError } = await supabase
          .from('topics')
          .select('id, title, roadmaps!inner(skills!inner(user_id, title))')
          .eq('id', topicId)
          .single();

        if (topicError || !topic) {
          res.status(404).json({ error: 'Topic not found' });
          return;
        }

        // @ts-ignore
        if (topic.roadmaps.skills.user_id !== req.userId) {
          res.status(403).json({ error: 'Forbidden' });
          return;
        }

        // @ts-ignore
        skillTitle = topic.roadmaps.skills.title;
      }

      // Generate quiz for the topic
      const questions = await generateQuiz(targetTopicId!, numQuestions);
      
      // Save quiz
      const quizId = await saveQuiz(targetTopicId!, questions);

      res.json({
        id: quizId,
        topicId: targetTopicId,
        skillTitle,
        questions: questions.map((q, index) => ({
          id: index,
          question: q.question,
          options: q.options,
          // Don't send correctAnswer or explanation to frontend
        })),
      });
    } catch (error: any) {
      console.error('Quiz generation error:', error);
      res.status(500).json({ error: 'Failed to generate quiz', details: error.message });
    }
  }
);

// GET /api/quizzes/:id - Get quiz by ID
quizzesRouter.get(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data: quiz, error } = await supabase
        .from('quizzes')
        .select('*, topics(id, title, roadmaps!inner(skills!inner(user_id)))')
        .eq('id', req.params.id)
        .single();

      if (error || !quiz) {
        res.status(404).json({ error: 'Quiz not found' });
        return;
      }

      // @ts-ignore
      if (quiz.topics.roadmaps.skills.user_id !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const questions = JSON.parse(quiz.questions as any);

      res.json({
        id: quiz.id,
        topicId: quiz.topic_id,
        // @ts-ignore
        topicTitle: quiz.topics.title,
        questions: questions.map((q: any, index: number) => ({
          id: index,
          question: q.question,
          options: q.options,
        })),
      });
    } catch (error) {
      throw error;
    }
  }
);

// POST /api/quizzes/:id/submit - Submit quiz answers
quizzesRouter.post(
  '/:id/submit',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = submitQuizSchema.parse(req.body);

      // Verify quiz ownership
      const { data: quiz, error: quizError } = await supabase
        .from('quizzes')
        .select('*, topics(roadmaps!inner(skills!inner(user_id)))')
        .eq('id', req.params.id)
        .single();

      if (quizError || !quiz) {
        res.status(404).json({ error: 'Quiz not found' });
        return;
      }

      // @ts-ignore
      if (quiz.topics.roadmaps.skills.user_id !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      // Submit and grade
      const result = await submitQuizAttempt(req.userId!, req.params.id, body.answers);

      // Award XP based on score
      if (result.percentage >= 70) {
        const xpReward = result.percentage === 100 ? 25 : 10;
        await supabase
          .from('user_progress')
          .upsert({
            user_id: req.userId!,
            total_xp: supabase.raw(`total_xp + ${xpReward}`),
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id',
          });
      }

      // Get correct answers with explanations
      const questions = JSON.parse(quiz.questions as any);
      const results = body.answers.map((answer, index) => ({
        questionId: index,
        yourAnswer: answer,
        correctAnswer: questions[index].correctAnswer,
        isCorrect: answer === questions[index].correctAnswer,
        explanation: questions[index].explanation || '',
      }));

      res.json({
        ...result,
        results,
        passed: result.percentage >= 70,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      throw error;
    }
  }
);

// GET /api/quizzes/topic/:topicId/attempts - Get quiz attempts for a topic
quizzesRouter.get(
  '/topic/:topicId/attempts',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Get quizzes for this topic
      const { data: quizzes, error: quizzesError } = await supabase
        .from('quizzes')
        .select('id')
        .eq('topic_id', req.params.topicId);

      if (quizzesError) throw new AppError(quizzesError.message, 400);

      if (!quizzes || quizzes.length === 0) {
        res.json([]);
        return;
      }

      const quizIds = quizzes.map(q => q.id);

      // Get attempts
      const { data: attempts, error: attemptsError } = await supabase
        .from('quiz_attempts')
        .select('*')
        .eq('user_id', req.userId!)
        .in('quiz_id', quizIds)
        .order('completed_at', { ascending: false });

      if (attemptsError) throw new AppError(attemptsError.message, 400);

      res.json(attempts || []);
    } catch (error) {
      throw error;
    }
  }
);

