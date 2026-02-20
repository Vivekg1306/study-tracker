import { useState, useEffect } from 'react';

const QUOTES = [
  { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "Learning is not attained by chance, it must be sought for with ardor and diligence.", author: "Abigail Adams" },
  { text: "The more that you read, the more things you will know.", author: "Dr. Seuss" },
  { text: "Education is the passport to the future.", author: "Malcolm X" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
  { text: "Knowledge is power. Information is liberating.", author: "Kofi Annan" },
  { text: "The capacity to learn is a gift; the ability to learn is a skill; the willingness to learn is a choice.", author: "Brian Herbert" },
  { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi" },
  { text: "The beautiful thing about learning is that no one can take it away from you.", author: "B.B. King" },
  { text: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
  { text: "The mind is not a vessel to be filled, but a fire to be kindled.", author: "Plutarch" },
  { text: "Learning never exhausts the mind.", author: "Leonardo da Vinci" },
  { text: "Tell me and I forget, teach me and I may remember, involve me and I learn.", author: "Benjamin Franklin" },
  { text: "The more you know, the more you realize you don't know.", author: "Aristotle" },
  { text: "Anyone who stops learning is old, whether at twenty or eighty.", author: "Henry Ford" },
  { text: "Education is not preparation for life; education is life itself.", author: "John Dewey" },
  { text: "Study hard what interests you the most in the most undisciplined, irreverent and original manner possible.", author: "Richard Feynman" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
];

interface MotivationalQuoteProps {
  variant?: 'compact' | 'full';
}

export default function MotivationalQuote({ variant = 'full' }: MotivationalQuoteProps) {
  const [quote, setQuote] = useState(QUOTES[0]);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Get quote based on day (consistent throughout the day)
    const today = new Date().toISOString().split('T')[0];
    const hash = today.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);
    const index = Math.abs(hash) % QUOTES.length;
    setQuote(QUOTES[index]);
  }, []);

  const getNewQuote = () => {
    setIsAnimating(true);
    setTimeout(() => {
      const currentIndex = QUOTES.indexOf(quote);
      const newIndex = (currentIndex + 1) % QUOTES.length;
      setQuote(QUOTES[newIndex]);
      setIsAnimating(false);
    }, 200);
  };

  if (variant === 'compact') {
    return (
      <div 
        onClick={getNewQuote}
        className="p-3 rounded-xl bg-gradient-to-r from-primary-500/10 to-accent-cyan/10 dark:from-primary-900/30 dark:to-accent-cyan/30 border border-primary-200/50 dark:border-primary-800/30 cursor-pointer hover:scale-[1.01] transition-transform"
      >
        <p className={`text-sm text-surface-700 dark:text-surface-300 italic transition-opacity duration-200 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
          "{quote.text}"
        </p>
        <p className={`text-xs text-surface-500 dark:text-surface-400 mt-1 transition-opacity duration-200 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
          — {quote.author}
        </p>
      </div>
    );
  }

  return (
    <div className="card p-5 bg-gradient-to-br from-primary-50 to-accent-cyan/20 dark:from-primary-900/20 dark:to-accent-cyan/10 border-primary-200/50 dark:border-primary-800/30">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/50 flex items-center justify-center text-xl flex-shrink-0">
          💡
        </div>
        <div className="flex-1">
          <h3 className="text-xs font-semibold text-primary-600 dark:text-primary-400 uppercase tracking-wide mb-2">
            Daily Inspiration
          </h3>
          <blockquote className={`text-surface-700 dark:text-surface-200 leading-relaxed transition-opacity duration-200 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
            <p className="text-lg italic">"{quote.text}"</p>
            <footer className="mt-2 text-sm text-surface-500 dark:text-surface-400">
              — {quote.author}
            </footer>
          </blockquote>
        </div>
        <button
          onClick={getNewQuote}
          className="p-2 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-900/50 text-primary-600 dark:text-primary-400 transition-colors"
          aria-label="Get new quote"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>
    </div>
  );
}

