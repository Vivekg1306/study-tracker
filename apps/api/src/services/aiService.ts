import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '../lib/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Gemini AI
const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const model = genAI?.getGenerativeModel({ model: 'gemini-pro' });

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

interface NoteSummary {
  summary: string;
  keyPoints: string[];
  concepts: string[];
}

interface Flashcard {
  question: string;
  answer: string;
}

interface LearningPlan {
  roadmap: {
    title: string;
    description: string;
    topics: Array<{
      title: string;
      description: string;
      estimatedHours: number;
      order: number;
      resources: string[];
      subtopics: string[];
    }>;
  };
  schedule: Array<{
    day: number;
    date: string;
    topics: string[];
    hoursAllocated: number;
    focus: string;
  }>;
  tips: string[];
}

// ========================================
// AI USAGE TRACKING
// ========================================

async function logAIUsage(
  userId: string,
  feature: string,
  model: string,
  promptTokens: number,
  completionTokens: number,
  responseTimeMs: number,
  cacheHit: boolean = false
) {
  const totalTokens = promptTokens + completionTokens;
  
  // Cost calculation (Gemini is FREE within limits)
  let costPer1kTokens = 0;
  if (model.includes('gpt-4')) {
    costPer1kTokens = 0.03; // OpenAI GPT-4
  } else if (model.includes('gpt-3.5')) {
    costPer1kTokens = 0.002; // OpenAI GPT-3.5
  } else if (model.includes('gemini')) {
    costPer1kTokens = 0; // Gemini is FREE!
  }
  
  const costUsd = (totalTokens / 1000) * costPer1kTokens;

  await supabase.from('ai_usage_log').insert([
    {
      user_id: userId,
      feature,
      model,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
      cost_usd: costUsd,
      response_time_ms: responseTimeMs,
      cache_hit: cacheHit,
    },
  ]);

  return { totalTokens, costUsd };
}

// ========================================
// NOTE SUMMARIZATION
// ========================================

export async function summarizeNote(
  userId: string,
  noteId: string,
  noteContent: string
): Promise<NoteSummary> {
  const startTime = Date.now();

  // Check cache first
  const { data: cached } = await supabase
    .from('note_summaries')
    .select('*')
    .eq('note_id', noteId)
    .single();

  if (cached) {
    await logAIUsage(userId, 'summarize', cached.model_used, 0, 0, 0, true);
    return {
      summary: cached.summary,
      keyPoints: cached.key_points,
      concepts: cached.concepts,
    };
  }

  if (!model) {
    // Fallback: Simple extractive summary
    return generateFallbackSummary(noteContent);
  }

  const prompt = `Analyze this study note and provide:
1. A concise summary (2-3 sentences)
2. Key points (3-5 bullet points)
3. Important concepts to remember (3-5 concepts)

Note content:
${noteContent.substring(0, 3000)}

Respond in JSON format:
{
  "summary": "...",
  "keyPoints": ["...", "..."],
  "concepts": ["...", "..."]
}`;

  try {
    const geminiResult = await model.generateContent(prompt);
    const response = await geminiResult.response;
    const text = response.text();

    const responseTime = Date.now() - startTime;
    
    // Clean up JSON from markdown code blocks if present
    let jsonText = text.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }
    
    const parsed = JSON.parse(jsonText);

    // Estimate tokens (Gemini doesn't provide exact counts)
    const promptTokens = Math.ceil(prompt.length / 4);
    const completionTokens = Math.ceil(text.length / 4);

    // Log usage
    const usage = await logAIUsage(
      userId,
      'summarize',
      'gemini-pro',
      promptTokens,
      completionTokens,
      responseTime
    );

    // Cache the result
    await supabase.from('note_summaries').insert([
      {
        note_id: noteId,
        summary: parsed.summary,
        key_points: parsed.keyPoints,
        concepts: parsed.concepts,
        model_used: 'gemini-pro',
        tokens_used: usage.totalTokens,
        cost_usd: usage.costUsd,
      },
    ]);

    return parsed;
  } catch (error) {
    console.error('Gemini summarize error:', error);
    return generateFallbackSummary(noteContent);
  }
}

function generateFallbackSummary(content: string): NoteSummary {
  // Simple fallback: extract first few sentences and lines starting with - or *
  const sentences = content.split(/[.!?]+/).slice(0, 3).join('. ') + '.';
  const lines = content.split('\n').filter((l) => l.trim().startsWith('-') || l.trim().startsWith('*'));
  const keyPoints = lines.slice(0, 5).map((l) => l.replace(/^[-*]\s*/, '').trim());

  return {
    summary: sentences,
    keyPoints: keyPoints.length > 0 ? keyPoints : ['Review the full note for details'],
    concepts: ['Key concepts from this topic'],
  };
}

// ========================================
// FLASHCARD GENERATION
// ========================================

export async function generateFlashcards(
  userId: string,
  noteId: string,
  noteContent: string,
  count: number = 5
): Promise<Flashcard[]> {
  const startTime = Date.now();

  if (!model) {
    return generateFallbackFlashcards(noteContent, count);
  }

  const prompt = `Generate ${count} flashcards from this study note.
Each flashcard should have:
- A clear question
- A concise answer

Make questions that test understanding, not just memorization.

Note content:
${noteContent.substring(0, 3000)}

Respond in JSON format:
{
  "flashcards": [
    {"question": "...", "answer": "..."},
    ...
  ]
}`;

  try {
    const geminiResult = await model.generateContent(prompt);
    const response = await geminiResult.response;
    const text = response.text();

    const responseTime = Date.now() - startTime;
    
    // Clean up JSON
    let jsonText = text.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }
    
    const result = JSON.parse(jsonText);

    // Estimate tokens
    const promptTokens = Math.ceil(prompt.length / 4);
    const completionTokens = Math.ceil(text.length / 4);

    await logAIUsage(
      userId,
      'flashcards',
      'gemini-pro',
      promptTokens,
      completionTokens,
      responseTime
    );

    return result.flashcards || [];
  } catch (error) {
    console.error('Gemini flashcards error:', error);
    return generateFallbackFlashcards(noteContent, count);
  }
}

function generateFallbackFlashcards(content: string, count: number): Flashcard[] {
  const cards: Flashcard[] = [];
  const lines = content.split('\n').filter((l) => l.trim().length > 10);

  for (let i = 0; i < Math.min(count, lines.length); i++) {
    cards.push({
      question: `What is important about: ${lines[i].substring(0, 50)}...?`,
      answer: lines[i],
    });
  }

  return cards;
}

// ========================================
// LEARNING PLAN GENERATION
// ========================================

export async function generateLearningPlan(
  userId: string,
  subject: string,
  days: number,
  hoursPerDay: number,
  currentLevel: 'beginner' | 'intermediate' | 'advanced'
): Promise<LearningPlan> {
  const startTime = Date.now();

  if (!model) {
    return generateFallbackLearningPlan(subject, days, hoursPerDay, currentLevel);
  }

  const totalHours = days * hoursPerDay;
  const today = new Date();

  const prompt = `Create a detailed ${days}-day learning plan for "${subject}".

User details:
- Current level: ${currentLevel}
- Available time: ${hoursPerDay} hours/day
- Total time: ${totalHours} hours

Requirements:
1. Break down into logical topics (8-15 topics)
2. Provide realistic time estimates
3. Order topics from beginner to advanced
4. Include 2-3 free online resources per topic
5. Add 2-3 subtopics per main topic
6. Create a day-by-day schedule
7. Include study tips

Respond in JSON format:
{
  "roadmap": {
    "title": "...",
    "description": "...",
    "topics": [
      {
        "title": "...",
        "description": "...",
        "estimatedHours": 3,
        "order": 1,
        "resources": ["url1", "url2"],
        "subtopics": ["...", "..."]
      }
    ]
  },
  "schedule": [
    {
      "day": 1,
      "date": "2025-10-22",
      "topics": ["Topic 1"],
      "hoursAllocated": 2,
      "focus": "..."
    }
  ],
  "tips": ["...", "...", "..."]
}`;

  try {
    const geminiResult = await model.generateContent(prompt);
    const response = await geminiResult.response;
    const text = response.text();

    const responseTime = Date.now() - startTime;
    
    // Clean up JSON
    let jsonText = text.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }
    
    const result = JSON.parse(jsonText);

    // Estimate tokens
    const promptTokens = Math.ceil(prompt.length / 4);
    const completionTokens = Math.ceil(text.length / 4);

    await logAIUsage(
      userId,
      'learning_plan',
      'gemini-pro',
      promptTokens,
      completionTokens,
      responseTime
    );

    // Add actual dates to schedule
    result.schedule?.forEach((day: any, index: number) => {
      const date = new Date(today);
      date.setDate(date.getDate() + index);
      day.date = date.toISOString().split('T')[0];
    });

    return result;
  } catch (error) {
    console.error('Gemini learning plan error:', error);
    return generateFallbackLearningPlan(subject, days, hoursPerDay, currentLevel);
  }
}

function generateFallbackLearningPlan(
  subject: string,
  days: number,
  hoursPerDay: number,
  level: string
): LearningPlan {
  const topics = [
    'Introduction and Basics',
    'Core Concepts',
    'Intermediate Topics',
    'Advanced Techniques',
    'Best Practices',
    'Real-world Applications',
  ];

  const hoursPerTopic = (days * hoursPerDay) / topics.length;

  return {
    roadmap: {
      title: `${subject} Learning Path`,
      description: `A ${days}-day plan to learn ${subject}`,
      topics: topics.map((title, index) => ({
        title,
        description: `Learn ${title.toLowerCase()} of ${subject}`,
        estimatedHours: Math.round(hoursPerTopic),
        order: index + 1,
        resources: ['Search online for tutorials', 'Check documentation'],
        subtopics: ['Fundamentals', 'Practice', 'Review'],
      })),
    },
    schedule: Array.from({ length: days }, (_, i) => ({
      day: i + 1,
      date: new Date(Date.now() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      topics: [topics[Math.floor((i / days) * topics.length)]],
      hoursAllocated: hoursPerDay,
      focus: 'Study and practice',
    })),
    tips: [
      'Take regular breaks',
      'Practice with real examples',
      'Review previous topics regularly',
    ],
  };
}

// ========================================
// QUIZ GENERATION (Enhanced)
// ========================================

export async function generateAdaptiveQuiz(
  userId: string,
  topicTitle: string,
  difficulty: 'easy' | 'medium' | 'hard',
  count: number = 5
): Promise<QuizQuestion[]> {
  if (!model) {
    return generateFallbackQuiz(topicTitle, count);
  }

  const prompt = `Generate ${count} multiple-choice questions about "${topicTitle}".

Difficulty level: ${difficulty}
- Easy: Basic recall and understanding
- Medium: Application and analysis
- Hard: Synthesis and evaluation

Each question should have:
- A clear question
- 4 answer options
- The index of the correct answer (0-3)
- A brief explanation

Respond in JSON format:
{
  "questions": [
    {
      "question": "...",
      "options": ["...", "...", "...", "..."],
      "correctAnswer": 0,
      "explanation": "..."
    }
  ]
}`;

  try {
    const startTime = Date.now();
    const geminiResult = await model.generateContent(prompt);
    const response = await geminiResult.response;
    const text = response.text();

    // Clean up JSON
    let jsonText = text.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }

    // Estimate tokens
    const promptTokens = Math.ceil(prompt.length / 4);
    const completionTokens = Math.ceil(text.length / 4);

    await logAIUsage(
      userId,
      'quiz',
      'gemini-pro',
      promptTokens,
      completionTokens,
      Date.now() - startTime
    );

    const result = JSON.parse(jsonText);
    return result.questions || [];
  } catch (error) {
    console.error('Gemini quiz error:', error);
    return generateFallbackQuiz(topicTitle, count);
  }
}

function generateFallbackQuiz(topicTitle: string, count: number): QuizQuestion[] {
  const questions: QuizQuestion[] = [];

  for (let i = 0; i < count; i++) {
    questions.push({
      question: `What is an important concept in ${topicTitle}?`,
      options: [
        'Understanding the fundamentals',
        'Memorizing without context',
        'Skipping practice',
        'Avoiding review',
      ],
      correctAnswer: 0,
      explanation: 'Understanding fundamentals is crucial for mastering any topic.',
    });
  }

  return questions;
}

export default {
  summarizeNote,
  generateFlashcards,
  generateLearningPlan,
  generateAdaptiveQuiz,
};

