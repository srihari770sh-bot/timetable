import React, { useEffect } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { useLocalStorage } from './hooks/useLocalStorage';
import useToast from './hooks/useToast';
import useNotifications from './hooks/useNotifications';
import MainLayout from './layouts/MainLayout';
import ToastContainer from './components/ToastContainer';

// Pages
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import DailyPlanner from './pages/DailyPlanner';
import WeeklyTimetable from './pages/WeeklyTimetable';
import MonthlyPlanner from './pages/MonthlyPlanner';
import Assignments from './pages/Assignments';
import GoalTracker from './pages/Goals';
import HabitTracker from './pages/Habits';
import StudyTimer from './pages/StudyTimer';
import Notes from './pages/Notes';
import ExamPlanner from './pages/ExamPlanner';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Help from './pages/Help';
import DocumentOrganizer from './pages/DocumentOrganizer';

// Styles
import './styles/index.css';

function AppContent() {
  const [theme, setTheme] = useLocalStorage('sp_theme', 'light');
  const [accent, setAccent] = useLocalStorage('sp_accent', 'indigo');
  const [userName] = useLocalStorage('sp_user_name', 'Student');
  const [habitLog] = useLocalStorage('sp_habit_log', {});
  const toast = useToast();
  const notif = useNotifications();
  const navigate = useNavigate();

  // Request notification permission on first visit
  useEffect(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      // Delay permission request slightly so it doesn't feel intrusive
      const timer = setTimeout(() => notif.requestPermission(), 3000);
      return () => clearTimeout(timer);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply theme & accent
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (accent !== 'indigo') {
      document.documentElement.setAttribute('data-accent', accent);
    } else {
      document.documentElement.removeAttribute('data-accent');
    }
  }, [accent]);

  // Calculate streak
  const getStreak = () => {
    let streak = 0;
    let d = new Date();
    while (true) {
      const ds = d.toISOString().split('T')[0];
      const anyDone = Object.keys(habitLog).some(k => k.startsWith(ds) && habitLog[k]);
      if (anyDone) { streak++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return streak;
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'd': e.preventDefault(); setTheme(t => t === 'dark' ? 'light' : 'dark'); break;
          case '1': e.preventDefault(); navigate('/dashboard'); break;
          case '2': e.preventDefault(); navigate('/daily-planner'); break;
          case '3': e.preventDefault(); navigate('/weekly-timetable'); break;
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate, setTheme]);

  return (
    <>
      <ToastContainer toasts={toast.toasts} onRemove={toast.removeToast} />
      <MainLayout
        userName={userName}
        streak={getStreak()}
        notifications={notif.notifications}
        onDismissNotification={notif.dismissNotification}
        onMarkAllRead={notif.markAllRead}
        onClearAll={notif.clearAll}
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/daily-planner" element={<DailyPlanner toast={toast} notif={notif} />} />
          <Route path="/weekly-timetable" element={<WeeklyTimetable toast={toast} />} />
          <Route path="/monthly-planner" element={<MonthlyPlanner toast={toast} />} />
          <Route path="/assignments" element={<Assignments toast={toast} notif={notif} />} />
          <Route path="/goals" element={<GoalTracker toast={toast} />} />
          <Route path="/habits" element={<HabitTracker toast={toast} />} />
          <Route path="/timer" element={<StudyTimer toast={toast} />} />
          <Route path="/notes" element={<Notes toast={toast} />} />
          <Route path="/documents" element={<DocumentOrganizer toast={toast} />} />
          <Route path="/exam-planner" element={<ExamPlanner toast={toast} />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings toast={toast} notif={notif} theme={theme} setTheme={setTheme} accent={accent} setAccent={setAccent} />} />
          <Route path="/help" element={<Help />} />
        </Routes>
      </MainLayout>
    </>
  );
}

export default function App() {
  const Router = import.meta.env.BASE_URL === '/timetable/' ? HashRouter : BrowserRouter;
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
