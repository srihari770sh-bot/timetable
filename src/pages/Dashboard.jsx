import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Filler, Legend
} from 'chart.js';
import {
  HiOutlineCheckCircle, HiOutlineClipboardDocumentList, HiOutlineClock,
  HiOutlineFlag, HiOutlineCalendarDays, HiOutlinePlus, HiOutlineSparkles,
  HiOutlineArrowTrendingUp
} from 'react-icons/hi2';
import { HiFire } from 'react-icons/hi2';
import { getGreeting, formatTime } from '../utils/helpers';
import { getDailyQuote } from '../utils/quotes';
import { useLocalStorage } from '../hooks/useLocalStorage';
import './Dashboard.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend);

export default function Dashboard() {
  const [time, setTime] = useState(new Date());
  const [tasks] = useLocalStorage('sp_tasks', []);
  const [assignments] = useLocalStorage('sp_assignments', []);
  const [goals] = useLocalStorage('sp_goals', []);
  const [habits] = useLocalStorage('sp_habits', []);
  const [sessions] = useLocalStorage('sp_study_sessions', []);
  const [userName] = useLocalStorage('sp_user_name', 'Student');
  const quote = getDailyQuote();

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter(t => t.date === today);
  const completedTasks = todayTasks.filter(t => t.completed);
  const completedPct = todayTasks.length ? Math.round((completedTasks.length / todayTasks.length) * 100) : 0;

  const pendingAssignments = assignments.filter(a => !a.completed);
  const totalStudyMins = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
  const completedGoals = goals.filter(g => g.completed).length;

  // Weekly productivity data (simulated from tasks)
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekData = days.map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay() + i + 1);
    const ds = d.toISOString().split('T')[0];
    const dayTasks = tasks.filter(t => t.date === ds);
    return dayTasks.length ? Math.round((dayTasks.filter(t => t.completed).length / dayTasks.length) * 100) : 0;
  });

  const chartData = {
    labels: days,
    datasets: [{
      label: 'Productivity %',
      data: weekData,
      borderColor: 'rgb(99, 102, 241)',
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: 'rgb(99, 102, 241)',
    }],
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, max: 100, grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { callback: v => v + '%' } },
      x: { grid: { display: false } },
    },
  };

  const upcomingAssignments = [...pendingAssignments]
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 4);

  return (
    <div className="dashboard-page">
      {/* Greeting */}
      <div className="dash-greeting animate-fade-in">
        <div>
          <h1>{getGreeting()}, {userName}! 👋</h1>
          <p className="dash-date">
            {time.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            {' · '}
            {formatTime(time)}
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="dash-stats animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1' }}>
            <HiOutlineCheckCircle />
          </div>
          <div>
            <div className="stat-value">{completedPct}%</div>
            <div className="stat-label">Tasks Done Today</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(236,72,153,0.1)', color: '#ec4899' }}>
            <HiOutlineClipboardDocumentList />
          </div>
          <div>
            <div className="stat-value">{pendingAssignments.length}</div>
            <div className="stat-label">Pending Assignments</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>
            <HiOutlineClock />
          </div>
          <div>
            <div className="stat-value">{Math.floor(totalStudyMins / 60)}h {totalStudyMins % 60}m</div>
            <div className="stat-label">Total Study Time</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
            <HiOutlineFlag />
          </div>
          <div>
            <div className="stat-value">{completedGoals}</div>
            <div className="stat-label">Goals Achieved</div>
          </div>
        </div>
      </div>

      <div className="dash-grid">
        {/* Chart */}
        <div className="card dash-chart-card animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="card-header">
            <h3><HiOutlineArrowTrendingUp /> Weekly Productivity</h3>
          </div>
          <div className="chart-wrap">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* Quote */}
        <div className="card dash-quote-card animate-fade-in" style={{ animationDelay: '0.25s' }}>
          <div className="quote-icon">💡</div>
          <blockquote className="quote-text">"{quote.text}"</blockquote>
          <p className="quote-author">— {quote.author}</p>
        </div>

        {/* Today's Tasks */}
        <div className="card dash-tasks-card animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="card-header">
            <h3><HiOutlineCalendarDays /> Today's Tasks</h3>
            <Link to="/daily-planner" className="btn btn-sm btn-ghost">View All</Link>
          </div>
          {todayTasks.length === 0 ? (
            <div className="empty-state">
              <p>No tasks for today. Start planning!</p>
              <Link to="/daily-planner" className="btn btn-sm btn-primary" style={{ marginTop: 12 }}>
                <HiOutlinePlus /> Add Task
              </Link>
            </div>
          ) : (
            <ul className="dash-task-list">
              {todayTasks.slice(0, 5).map(task => (
                <li key={task.id} className={`dash-task-item ${task.completed ? 'done' : ''}`}>
                  <span className={`task-dot priority-${task.priority || 'low'}`} />
                  <span className="task-text">{task.title}</span>
                  {task.completed && <HiOutlineCheckCircle className="task-check" />}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upcoming Assignments */}
        <div className="card dash-upcoming-card animate-fade-in" style={{ animationDelay: '0.35s' }}>
          <div className="card-header">
            <h3><HiOutlineClipboardDocumentList /> Upcoming Due</h3>
            <Link to="/assignments" className="btn btn-sm btn-ghost">View All</Link>
          </div>
          {upcomingAssignments.length === 0 ? (
            <div className="empty-state">
              <p>No upcoming assignments</p>
            </div>
          ) : (
            <ul className="dash-task-list">
              {upcomingAssignments.map(a => (
                <li key={a.id} className="dash-task-item">
                  <span className={`task-dot priority-${a.priority || 'low'}`} />
                  <div>
                    <span className="task-text">{a.title}</span>
                    <span className="task-meta">Due: {new Date(a.dueDate).toLocaleDateString()}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card dash-actions-card animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <h3>Quick Actions</h3>
          <div className="quick-actions">
            <Link to="/daily-planner" className="quick-action-btn">
              <HiOutlineCalendarDays /> Plan Today
            </Link>
            <Link to="/timer" className="quick-action-btn">
              <HiOutlineClock /> Start Timer
            </Link>
            <Link to="/notes" className="quick-action-btn">
              <HiOutlineSparkles /> New Note
            </Link>
            <Link to="/goals" className="quick-action-btn">
              <HiOutlineFlag /> Set Goal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
