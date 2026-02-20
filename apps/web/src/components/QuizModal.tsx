import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface QuizModalProps {
  skillId: string;
  skillTitle: string;
  onClose: () => void;
}

export default function QuizModal({ skillId, skillTitle, onClose }: QuizModalProps) {
  const [quiz, setQuiz] = useState<any>(null);
  const [answers, setAnswers] = useState<{ [key: number]: number }>({});
  const [result, setResult] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const queryClient = useQueryClient();

  const generateQuizMutation = useMutation({
    mutationFn: () => api.generateQuiz(skillId, 5),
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

  const handleGenerate = () => {
    setIsGenerating(true);
    generateQuizMutation.mutate();
  };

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
  };

  const allAnswered = quiz && quiz.questions.every((_: any, index: number) => answers[index] !== undefined);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Quiz: {skillTitle}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {!quiz && !result && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🧠</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Ready to Test Your Knowledge?</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              We'll generate 5 questions to test what you've learned about {skillTitle}.
            </p>
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="btn btn-primary"
            >
              {isGenerating ? 'Generating Quiz...' : 'Start Quiz'}
            </button>
          </div>
        )}

        {quiz && !result && (
          <div className="space-y-6">
            {quiz.questions.map((question: any, index: number) => (
              <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-start space-x-2 mb-3">
                  <span className="bg-primary-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {index + 1}
                  </span>
                  <p className="font-medium text-gray-900 dark:text-white">{question.question}</p>
                </div>

                <div className="space-y-2 ml-8">
                  {question.options.map((option: string, optionIndex: number) => (
                    <label
                      key={optionIndex}
                      className={`flex items-center p-3 rounded cursor-pointer transition ${
                        answers[index] === optionIndex
                          ? 'bg-primary-100 dark:bg-primary-900 border-2 border-primary-500'
                          : 'bg-white dark:bg-gray-600 border-2 border-gray-200 dark:border-gray-500 hover:border-primary-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${index}`}
                        checked={answers[index] === optionIndex}
                        onChange={() => handleAnswer(index, optionIndex)}
                        className="mr-3"
                      />
                      <span className="text-gray-700 dark:text-gray-200">{option}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex space-x-3 pt-4">
              <button onClick={onClose} className="btn btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={!allAnswered || submitQuizMutation.isPending}
                className="btn btn-primary flex-1"
              >
                {submitQuizMutation.isPending ? 'Submitting...' : 'Submit Quiz'}
              </button>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-6">
            {/* Result Header */}
            <div className={`text-center p-6 rounded-lg ${
              result.passed
                ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200'
                : 'bg-gradient-to-br from-orange-50 to-yellow-50 border-2 border-orange-200'
            }`}>
              <div className="text-6xl mb-3">
                {result.percentage === 100 ? '🎉' : result.passed ? '✅' : '📚'}
              </div>
              <h3 className="text-2xl font-bold mb-2">
                {result.percentage === 100
                  ? 'Perfect Score!'
                  : result.passed
                  ? 'Well Done!'
                  : 'Keep Studying!'}
              </h3>
              <div className="text-4xl font-bold text-gray-900 mb-2">
                {result.score} / {result.totalQuestions}
              </div>
              <div className="text-lg text-gray-600">
                {result.percentage}% • {result.passed ? 'Passed' : 'Try again'}
              </div>
            </div>

            {/* Detailed Results */}
            <div className="space-y-4">
              {result.results.map((r: any, index: number) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg ${
                    r.isCorrect
                      ? 'bg-green-50 border-2 border-green-200'
                      : 'bg-red-50 border-2 border-red-200'
                  }`}
                >
                  <div className="flex items-start space-x-2">
                    <span
                      className={`rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                        r.isCorrect ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">
                        {quiz.questions[index].question}
                      </p>
                      {!r.isCorrect && (
                        <div className="text-sm space-y-1">
                          <div className="text-red-700 dark:text-red-400">
                            Your answer: {quiz.questions[index].options[r.yourAnswer]}
                          </div>
                          <div className="text-green-700 dark:text-green-400">
                            Correct: {quiz.questions[index].options[r.correctAnswer]}
                          </div>
                        </div>
                      )}
                      {r.explanation && (
                        <div className="mt-2 text-sm text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 p-2 rounded">
                          💡 {r.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex space-x-3">
              <button onClick={onClose} className="btn btn-secondary flex-1">
                Close
              </button>
              <button onClick={handleRetry} className="btn btn-primary flex-1">
                Try Another Quiz
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

