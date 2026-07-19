import React from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale,
  PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { useLocalStorage } from '../hooks/useLocalStorage';
import './Analytics.css';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function Analytics() {
  const [tasks] = useLocalStorage('sp_tasks', []);
  const [assignments] = useLocalStorage('sp_assignments', []);
  const [goals] = useLocalStorage('sp_goals', []);
  const [sessions] = useLocalStorage('sp_study_sessions', []);
  const [habitLog] = useLocalStorage('sp_habit_log', {});
  const [habits] = useLocalStorage('sp_habits_list', []);

  // Task completion by weekday
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekTaskData = weekDays.map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay() + i + 1);
    const ds = d.toISOString().split('T')[0];
    const dt = tasks.filter(t => t.date === ds);
    return dt.length ? Math.round((dt.filter(t => t.completed).length / dt.length) * 100) : 0;
  });

  // Assignment status
  const assignDone = assignments.filter(a => a.completed).length;
  const assignPending = assignments.length - assignDone;

  // Study hours by day (last 7 days)
  const studyByDay = weekDays.map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - d.getDay() + i + 1);
    const ds = d.toISOString().split('T')[0];
    return sessions.filter(s => s.date?.startsWith(ds)).reduce((sum, s) => sum + (s.duration || 0), 0);
  });

  // Goal stats
  const goalDone = goals.filter(g => g.completed).length;
  const goalPending = goals.length - goalDone;

  // Habit consistency (last 30 days)
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - 29 + i);
    const ds = d.toISOString().split('T')[0];
    const done = habits.filter(h => habitLog[`${ds}-${h.id}`]).length;
    return habits.length ? Math.round((done / habits.length) * 100) : 0;
  });

  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.04)' } }, x: { grid: { display: false } } }
  };

  return (
    <div className="analytics-page">
      <div className="page-header">
        <h1 className="page-title">Progress Analytics</h1>
        <p className="page-subtitle">Track your productivity with detailed insights</p>
      </div>

      {/* Summary Cards */}
      <div className="analytics-summary">
        <div className="summary-card card">
          <h4>Tasks Completed</h4>
          <span className="summary-val">{tasks.filter(t => t.completed).length}</span>
          <span className="summary-sub">of {tasks.length} total</span>
        </div>
        <div className="summary-card card">
          <h4>Study Hours</h4>
          <span className="summary-val">{Math.floor(sessions.reduce((s, sess) => s + sess.duration, 0) / 60)}</span>
          <span className="summary-sub">hours logged</span>
        </div>
        <div className="summary-card card">
          <h4>Goals Achieved</h4>
          <span className="summary-val">{goalDone}</span>
          <span className="summary-sub">of {goals.length} goals</span>
        </div>
        <div className="summary-card card">
          <h4>Assignments Done</h4>
          <span className="summary-val">{assignDone}</span>
          <span className="summary-sub">of {assignments.length} total</span>
        </div>
      </div>

      <div className="analytics-grid">
        {/* Weekly Productivity */}
        <div className="card analytics-chart">
          <h3>Weekly Productivity</h3>
          <div className="chart-container">
            <Bar data={{ labels: weekDays, datasets: [{ label: 'Completion %', data: weekTaskData, backgroundColor: 'rgba(99,102,241,0.7)', borderRadius: 6 }] }} options={chartOpts} />
          </div>
        </div>

        {/* Assignment Status */}
        <div className="card analytics-chart">
          <h3>Assignment Status</h3>
          <div className="chart-container" style={{ maxWidth: 220, margin: '0 auto' }}>
            <Doughnut data={{ labels: ['Completed', 'Pending'], datasets: [{ data: [assignDone, assignPending], backgroundColor: ['#10b981', '#e2e5ef'], borderWidth: 0 }] }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
          </div>
        </div>

        {/* Study Hours */}
        <div className="card analytics-chart">
          <h3>Study Minutes This Week</h3>
          <div className="chart-container">
            <Bar data={{ labels: weekDays, datasets: [{ label: 'Minutes', data: studyByDay, backgroundColor: 'rgba(236,72,153,0.7)', borderRadius: 6 }] }} options={chartOpts} />
          </div>
        </div>

        {/* Goal Progress */}
        <div className="card analytics-chart">
          <h3>Goal Progress</h3>
          <div className="chart-container" style={{ maxWidth: 220, margin: '0 auto' }}>
            <Doughnut data={{ labels: ['Achieved', 'In Progress'], datasets: [{ data: [goalDone, goalPending], backgroundColor: ['#f59e0b', '#e2e5ef'], borderWidth: 0 }] }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
          </div>
        </div>

        {/* Habit Consistency */}
        <div className="card analytics-chart full-width">
          <h3>Habit Consistency (Last 30 Days)</h3>
          <div className="chart-container">
            <Line data={{
              labels: last30.map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 29 + i); return `${d.getMonth() + 1}/${d.getDate()}`; }),
              datasets: [{ label: 'Consistency %', data: last30, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, tension: 0.4, pointRadius: 2 }]
            }} options={{ ...chartOpts, scales: { ...chartOpts.scales, y: { ...chartOpts.scales.y, max: 100, ticks: { callback: v => v + '%' } } } }} />
          </div>
        </div>
      </div>
    </div>
  );
}
