import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

interface VoiceAssistantProps {
  onClose: () => void;
}

export default function VoiceAssistant({ onClose }: VoiceAssistantProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ type: 'user' | 'bot'; text: string }>>([]);
  const [inputText, setInputText] = useState('');
  const recognitionRef = useRef<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if browser supports Speech Recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const speechResult = event.results[0][0].transcript;
        setTranscript(speechResult);
        handleCommand(speechResult);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
        setResponse('Sorry, I couldn\'t hear you. Please try again.');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startListening = () => {
    if (recognitionRef.current) {
      setTranscript('');
      setResponse('');
      setIsListening(true);
      recognitionRef.current.start();
    } else {
      setResponse('Voice recognition is not supported in your browser. Please use Chrome, Edge, or Safari.');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleCommand = (command: string) => {
    const lowerCommand = command.toLowerCase();
    let responseText = '';

    // Navigation commands
    if (lowerCommand.includes('dashboard') || lowerCommand.includes('home')) {
      responseText = 'Opening dashboard';
      navigate('/');
    } else if (lowerCommand.includes('timetable') || lowerCommand.includes('schedule')) {
      responseText = 'Opening timetable';
      navigate('/timetable');
    } else if (lowerCommand.includes('notes')) {
      responseText = 'Opening notes';
      navigate('/notes');
    } else if (lowerCommand.includes('flashcard')) {
      responseText = 'Opening flashcards';
      navigate('/flashcards');
    } else if (lowerCommand.includes('analytics')) {
      responseText = 'Opening analytics';
      navigate('/analytics');
    } else if (lowerCommand.includes('achievement')) {
      responseText = 'Opening achievements';
      navigate('/achievements');
    } else if (lowerCommand.includes('learning plan') || lowerCommand.includes('plans')) {
      responseText = 'Opening learning plans';
      navigate('/learning-plans');
    }
    // Study suggestions
    else if (lowerCommand.includes('what should i study') || lowerCommand.includes('study suggestion')) {
      responseText = 'Check your dashboard for AI-powered study suggestions based on your recent activity.';
    } else if (lowerCommand.includes('generate quiz')) {
      responseText = 'Go to any skill page and click the "Generate Quiz" button to create a personalized quiz.';
    } else if (lowerCommand.includes('create note') || lowerCommand.includes('add note')) {
      responseText = 'Opening notes page. You can create a new note there.';
      navigate('/notes');
    } else if (lowerCommand.includes('review flashcard') || lowerCommand.includes('study flashcard')) {
      responseText = 'Opening flashcards. Click "Start Review" to begin studying.';
      navigate('/flashcards');
    } else if (lowerCommand.includes('summarize')) {
      responseText = 'Open any note and click the AI Summarize button to get a summary with key points.';
    } else if (lowerCommand.includes('progress') || lowerCommand.includes('how am i doing')) {
      responseText = 'Check the analytics page for detailed progress reports and charts.';
      navigate('/analytics');
    } else if (lowerCommand.includes('streak') || lowerCommand.includes('xp')) {
      responseText = 'Your XP and streak are displayed at the top of every page. Keep studying daily to maintain your streak!';
    }
    // Help commands
    else if (lowerCommand.includes('help') || lowerCommand.includes('what can you do')) {
      responseText = 'I can help you navigate the app, check your progress, and provide study tips. Try saying: "What should I study?", "Open flashcards", "Generate quiz", "Show my progress", or "Create note".';
    } else {
      responseText = `I heard "${command}". Try commands like: "Open dashboard", "What should I study?", "Review flashcards", or "Show my progress".`;
    }

    setResponse(responseText);
    setChatHistory(prev => [
      ...prev,
      { type: 'user', text: command },
      { type: 'bot', text: responseText }
    ]);
    speak(responseText);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      handleCommand(inputText);
      setInputText('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 z-[200] flex items-center justify-center p-4">
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">🎤</span>
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Voice Assistant
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Speak or type your command
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {chatHistory.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-6xl mb-4">🎙️</div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Welcome to Voice Assistant!
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Say or type commands like:
              </p>
              <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <p>• "What should I study?"</p>
                <p>• "Open flashcards"</p>
                <p>• "Generate quiz"</p>
                <p>• "Show my progress"</p>
                <p>• "Create note"</p>
              </div>
            </div>
          ) : (
            chatHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.type === 'user'
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                  }`}
                >
                  <p className="text-sm">{msg.text}</p>
                </div>
              </div>
            ))
          )}

          {/* Listening Indicator */}
          {isListening && (
            <div className="flex justify-start">
              <div className="bg-blue-100 dark:bg-blue-900/20 text-blue-900 dark:text-blue-200 rounded-lg px-4 py-2">
                <p className="text-sm flex items-center">
                  <span className="animate-pulse mr-2">🎤</span>
                  Listening...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700">
          <form onSubmit={handleTextSubmit} className="flex space-x-2 mb-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type your command or question..."
              className="input flex-1"
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!inputText.trim()}
            >
              Send
            </button>
          </form>

          <div className="flex justify-center">
            {!isListening ? (
              <button
                onClick={startListening}
                className="btn btn-primary flex items-center space-x-2"
              >
                <span>🎤</span>
                <span>Start Voice Command</span>
              </button>
            ) : (
              <button
                onClick={stopListening}
                className="btn bg-red-600 hover:bg-red-700 text-white flex items-center space-x-2"
              >
                <span className="animate-pulse">⏹️</span>
                <span>Stop Listening</span>
              </button>
            )}
          </div>

          <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-2">
            {recognitionRef.current
              ? 'Voice recognition ready (Chrome, Edge, Safari)'
              : 'Voice recognition not supported. Use text input.'}
          </p>
        </div>
      </div>
    </div>
  );
}

