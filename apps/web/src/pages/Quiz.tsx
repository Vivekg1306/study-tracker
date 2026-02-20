import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function Quiz() {
  const { skillId } = useParams<{ skillId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const skillTitle = searchParams.get('title') || '';
  
  const [quiz, setQuiz] = useState<any>(null);
  const [answers, setAnswers] = useState<{ [key: number]: number }>({});
  const [result, setResult] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const queryClient = useQueryClient();

  const generateQuizMutation = useMutation({
    mutationFn: () => api.generateQuiz(skillId!, 5),
    onSuccess: (data) => {
      setQuiz(data);
      setIsGenerating(false);
    },
    onError: () => {
      setIsGenerating(false);
    },
  });

  const submitQuizMutation = useMutation({
    mutationFn: (answersArray: number[]) => api.submitQuiz(quiz.id, answersArray),
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ['user-progress'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
    },
  });

  useEffect(() => {
    generateQuizMutation.mutate();
  }, []);

  const handleAnswer = (questionId: number, answerIndex: number) => {
    setAnswers({ ...answers, [questionId]: answerIndex });
  };

  const handleSubmit = () => {
    const answersArray = quiz.questions.map((_: any, index: number) => answers[index] ?? -1);
    submitQuizMutation.mutate(answersArray);
  };

  const handleRetry = () => {
    setQuiz(null);
    setAnswers({});
    setResult(null);
    setIsGenerating(true);
    generateQuizMutation.mutate();
  };

  const handleClose = () => {
    navigate(`/skills/${skillId}`);
  };

  const allAnswered = quiz && quiz.questions.every((_: any, index: number) => answers[index] !== undefined);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <button
            onClick={handleClose}
            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 mb-2 flex items-center"
          >
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to {skillTitle}
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Quiz: {skillTitle}
          </h1>
        </div>
      </div>

      {/* Loading State */}
      {isGenerating && !quiz && (
        <div className="card text-center py-16">
          <div className="text-6xl mb-4 animate-bounce">🧠</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Generating Your Quiz...
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Creating 5 personalized questions based on your learning progress
          </p>
          <div className="mt-6 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        </div>
      )}

      {/* Quiz Questions */}
      {quiz && !result && (
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {Object.keys(answers).length} / {quiz.questions.length} answered
              </div>
              <div className="text-sm font-medium text-primary-600 dark:text-primary-400">
                {Math.round((Object.keys(answers).length / quiz.questions.length) * 100)}% Complete
              </div>
            </div>

            <div className="space-y-8">
              {quiz.questions.map((question: any, index: number) => (
                <div key={index} className="pb-8 border-b border-gray-200 dark:border-gray-700 last:border-0 last:pb-0">
                  <div className="flex items-start space-x-3 mb-4">
                    <span className="bg-primary-600 dark:bg-primary-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {index + 1}
                    </span>
                    <p className="font-medium text-lg text-gray-900 dark:text-white pt-1">
                      {question.question}
                    </p>
                  </div>

                  <div className="space-y-3 ml-11">
                    {question.options.map((option: string, optionIndex: number) => (
                      <label
                        key={optionIndex}
                        className={`flex items-start p-4 rounded-lg cursor-pointer transition-all ${
                          answers[index] === optionIndex
                            ? 'bg-primary-100 dark:bg-primary-900 border-2 border-primary-500 dark:border-primary-400 shadow-md'
                            : 'bg-gray-50 dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-500 hover:shadow'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${index}`}
                          checked={answers[index] === optionIndex}
                          onChange={() => handleAnswer(index, optionIndex)}
                          className="mt-1 mr-3 flex-shrink-0"
                        />
                        <span className="text-gray-700 dark:text-gray-200 flex-1">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="card bg-gradient-to-r from-primary-50 to-purple-50 dark:from-primary-950 dark:to-purple-950 border-primary-200 dark:border-primary-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                  Ready to Submit?
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {allAnswered 
                    ? "You've answered all questions! Submit to see your results." 
                    : `${quiz.questions.length - Object.keys(answers).length} question${quiz.questions.length - Object.keys(answers).length !== 1 ? 's' : ''} remaining`
                  }
                </p>
              </div>
              <div className="flex space-x-3">
                <button onClick={handleClose} className="btn btn-secondary">
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!allAnswered || submitQuizMutation.isPending}
                  className="btn btn-primary px-8"
                >
                  {submitQuizMutation.isPending ? 'Submitting...' : 'Submit Quiz'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-6">
          {/* Result Header */}
          <div className={`card text-center p-8 ${
            result.passed
              ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 border-green-200 dark:border-green-800'
              : 'bg-gradient-to-br from-orange-50 to-yellow-50 dark:from-orange-950 dark:to-yellow-950 border-orange-200 dark:border-orange-800'
          }`}>
            <div className="text-7xl mb-4">
              {result.percentage === 100 ? '🎉' : result.passed ? '✅' : '📚'}
            </div>
            <h2 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">
              {result.percentage === 100
                ? 'Perfect Score!'
                : result.passed
                ? 'Well Done!'
                : 'Keep Studying!'}
            </h2>
            <div className="text-5xl font-bold text-gray-900 dark:text-white mb-3">
              {result.score} / {result.totalQuestions}
            </div>
            <div className="text-xl text-gray-700 dark:text-gray-300 mb-4">
              {result.percentage}% • {result.passed ? 'Passed ✓' : 'Try again'}
            </div>
            {result.xpEarned && (
              <div className="inline-flex items-center bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 px-4 py-2 rounded-full font-semibold">
                ⭐ +{result.xpEarned} XP Earned!
              </div>
            )}
          </div>

          {/* Detailed Results */}
          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Detailed Results
            </h3>
            <div className="space-y-6">
              {result.results.map((r: any, index: number) => (
                <div
                  key={index}
                  className={`p-5 rounded-lg border-2 ${
                    r.isCorrect
                      ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
                      : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <span
                      className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                        r.isCorrect 
                          ? 'bg-green-500 dark:bg-green-600 text-white' 
                          : 'bg-red-500 dark:bg-red-600 text-white'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white mb-3">
                        {quiz.questions[index].question}
                      </p>
                      {!r.isCorrect && (
                        <div className="text-sm space-y-2 mb-3">
                          <div className="flex items-start">
                            <span className="text-red-700 dark:text-red-400 font-medium mr-2">✗</span>
                            <div>
                              <span className="text-red-700 dark:text-red-400 font-medium">Your answer:</span>
                              <span className="text-red-600 dark:text-red-300 ml-2">
                                {quiz.questions[index].options[r.yourAnswer]}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-start">
                            <span className="text-green-700 dark:text-green-400 font-medium mr-2">✓</span>
                            <div>
                              <span className="text-green-700 dark:text-green-400 font-medium">Correct:</span>
                              <span className="text-green-600 dark:text-green-300 ml-2">
                                {quiz.questions[index].options[r.correctAnswer]}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      {r.isCorrect && (
                        <div className="text-sm text-green-700 dark:text-green-400 font-medium mb-3">
                          ✓ Correct answer!
                        </div>
                      )}
                      {r.explanation && (
                        <div className="mt-3 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 p-3 rounded border border-gray-200 dark:border-gray-700">
                          <strong className="text-gray-900 dark:text-white">💡 Explanation:</strong>
                          <p className="mt-1">{r.explanation}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="card bg-gray-50 dark:bg-gray-800">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">What's Next?</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Continue learning or take another quiz to improve your score
                </p>
              </div>
              <div className="flex space-x-3">
                <button onClick={handleClose} className="btn btn-secondary">
                  Back to Skill
                </button>
                <button onClick={handleRetry} className="btn btn-primary">
                  Take Another Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

