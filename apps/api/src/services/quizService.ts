import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '../lib/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Gemini AI
const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const model = genAI?.getGenerativeModel({ model: 'gemini-pro' });

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number; // Index of correct option
  explanation?: string;
}

export async function generateQuiz(
  topicId: string,
  numQuestions: number = 5
): Promise<QuizQuestion[]> {
  try {
    // Get topic details
    const { data: topic, error } = await supabase
      .from('topics')
      .select('title, est_minutes')
      .eq('id', topicId)
      .single();

    if (error || !topic) {
      throw new Error('Topic not found');
    }

    const prompt = `Generate ${numQuestions} multiple-choice questions about "${topic.title}".
Each question should test understanding of the topic.

Return ONLY a valid JSON array with this exact structure:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Brief explanation of why this is correct"
  }
]

Rules:
- Each question must have exactly 4 options
- correctAnswer is the index (0-3) of the correct option
- Make questions practical and test real understanding
- Vary difficulty from easy to medium`;

    // Use Gemini if API key is provided
    if (model) {
      const fullPrompt = `You are an expert teacher creating educational quiz questions. Return only valid JSON arrays.

${prompt}`;

      const result = await model.generateContent(fullPrompt);
      const response = await result.response;
      const text = response.text();

      // Clean up JSON from markdown code blocks if present
      let jsonText = text.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\n?/g, '');
      }

      const questions = JSON.parse(jsonText);
      return questions;
    } else {
      // Fallback: Generate sample questions without AI
      return generateSampleQuestions(topic.title, numQuestions);
    }
  } catch (error: any) {
    console.error('Quiz generation error:', error);
    // Fallback to sample questions on error
    const { data: topic } = await supabase
      .from('topics')
      .select('title')
      .eq('id', topicId)
      .single();
    
    return generateSampleQuestions(topic?.title || 'General Topic', numQuestions);
  }
}

// Fallback function for when OpenAI is not available
function generateSampleQuestions(topicTitle: string, num: number): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  
  for (let i = 0; i < num; i++) {
    questions.push({
      question: `What is an important concept related to ${topicTitle}?`,
      options: [
        'Understanding the fundamentals',
        'Memorizing without context',
        'Skipping practice',
        'Avoiding review',
      ],
      correctAnswer: 0,
      explanation: 'Understanding fundamentals is always the most important starting point for any topic.',
    });
  }
  
  return questions;
}

export async function saveQuiz(topicId: string, questions: QuizQuestion[]): Promise<string> {
  const { data, error } = await supabase
    .from('quizzes')
    .insert({
      topic_id: topicId,
      questions: JSON.stringify(questions),
    })
    .select()
    .single();

  if (error) throw error;
  
  return data.id;
}

export async function submitQuizAttempt(
  userId: string,
  quizId: string,
  answers: number[]
): Promise<{ score: number; totalQuestions: number; percentage: number }> {
  // Get quiz
  const { data: quiz, error: quizError } = await supabase
    .from('quizzes')
    .select('questions')
    .eq('id', quizId)
    .single();

  if (quizError) throw quizError;

  const questions = JSON.parse(quiz.questions as any) as QuizQuestion[];
  
  // Calculate score
  let score = 0;
  answers.forEach((answer, index) => {
    if (questions[index] && answer === questions[index].correctAnswer) {
      score++;
    }
  });

  const totalQuestions = questions.length;
  const percentage = Math.round((score / totalQuestions) * 100);

  // Save attempt
  const { error: attemptError } = await supabase
    .from('quiz_attempts')
    .insert({
      user_id: userId,
      quiz_id: quizId,
      score,
      total_questions: totalQuestions,
      answers: JSON.stringify(answers),
    });

  if (attemptError) throw attemptError;

  return { score, totalQuestions, percentage };
}

