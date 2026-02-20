import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import SkillDetail from './pages/SkillDetail';
import Timetable from './pages/Timetable';
import Analytics from './pages/Analytics';
import Achievements from './pages/Achievements';
import Quiz from './pages/Quiz';
import NotesLibrary from './pages/NotesLibrary';
import LearningPlans from './pages/LearningPlans';
import Flashcards from './pages/Flashcards';
import Portfolio from './pages/Portfolio';
import Journal from './pages/Journal';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Community from './pages/Community';
import Layout from './components/Layout';
import PWAInstallPrompt from './components/PWAInstallPrompt';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950" role="status" aria-label="Loading">
        <div className="text-center">
          {/* Logo */}
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-xl shadow-primary-500/25 animate-pulse">
            <svg className="w-9 h-9 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          {/* Spinner */}
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-surface-200 dark:border-surface-700 border-t-primary-600 dark:border-t-primary-400" />
          <p className="mt-4 text-sm text-surface-500 dark:text-surface-400 font-medium">Loading your study space...</p>
        </div>
      </div>
    );
  }
  
  return user ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="skills/:skillId" element={<SkillDetail />} />
          <Route path="skills/:skillId/quiz" element={<Quiz />} />
          <Route path="timetable" element={<Timetable />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="achievements" element={<Achievements />} />
          <Route path="notes" element={<NotesLibrary />} />
          <Route path="learning-plans" element={<LearningPlans />} />
          <Route path="flashcards" element={<Flashcards />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="journal" element={<Journal />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="community" element={<Community />} />
        </Route>
      </Routes>
      
      {/* PWA Install Prompt */}
      <PWAInstallPrompt />
    </BrowserRouter>
  );
}

export default App;
