import React from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineSquares2X2, HiOutlineCalendarDays, HiOutlineClipboardDocumentList,
  HiOutlineFlag, HiOutlineSparkles, HiOutlineClock, HiOutlineDocumentText,
  HiOutlineChartBarSquare, HiOutlineArrowRight, HiOutlineRocketLaunch
} from 'react-icons/hi2';
import './Home.css';

const features = [
  { icon: HiOutlineSquares2X2, title: 'Smart Dashboard', desc: 'Get an overview of your productivity at a glance', path: '/dashboard', color: '#6366f1' },
  { icon: HiOutlineCalendarDays, title: 'Daily Planner', desc: 'Plan your day hour by hour with smart scheduling', path: '/daily-planner', color: '#8b5cf6' },
  { icon: HiOutlineClipboardDocumentList, title: 'Assignment Tracker', desc: 'Never miss a deadline with priority tracking', path: '/assignments', color: '#ec4899' },
  { icon: HiOutlineFlag, title: 'Goal Tracker', desc: 'Set and achieve daily, weekly & monthly goals', path: '/goals', color: '#f59e0b' },
  { icon: HiOutlineSparkles, title: 'Habit Builder', desc: 'Build consistency with streak tracking & heatmaps', path: '/habits', color: '#10b981' },
  { icon: HiOutlineClock, title: 'Study Timer', desc: 'Pomodoro timer with focus mode & session history', path: '/timer', color: '#06b6d4' },
  { icon: HiOutlineDocumentText, title: 'Smart Notes', desc: 'Organized notes with colors, pins & checklists', path: '/notes', color: '#3b82f6' },
  { icon: HiOutlineChartBarSquare, title: 'Analytics', desc: 'Track your progress with beautiful charts', path: '/analytics', color: '#f97316' },
];

export default function Home() {
  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="home-hero">
        <div className="hero-badge">
          <HiOutlineRocketLaunch /> Student Productivity Suite
        </div>
        <h1 className="hero-title">
          Organize Your <span className="hero-gradient">Student Life</span> Like Never Before
        </h1>
        <p className="hero-subtitle">
          A beautiful, all-in-one productivity planner designed for students. 
          Track assignments, build habits, manage your timetable, and achieve your goals.
        </p>
        <div className="hero-actions">
          <Link to="/dashboard" className="btn btn-primary btn-lg">
            Open Dashboard <HiOutlineArrowRight />
          </Link>
          <Link to="/daily-planner" className="btn btn-secondary btn-lg">
            Start Planning
          </Link>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <span className="hero-stat-value">14</span>
            <span className="hero-stat-label">Powerful Tools</span>
          </div>
          <div className="hero-stat-divider" />
          <div className="hero-stat">
            <span className="hero-stat-value">100%</span>
            <span className="hero-stat-label">Offline Ready</span>
          </div>
          <div className="hero-stat-divider" />
          <div className="hero-stat">
            <span className="hero-stat-value">Free</span>
            <span className="hero-stat-label">Forever</span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="home-features">
        <h2 className="section-title">Everything You Need</h2>
        <p className="section-subtitle">Powerful tools designed to help you stay organized and productive</p>
        <div className="features-grid">
          {features.map((f, i) => (
            <Link
              to={f.path}
              key={f.title}
              className="feature-card card"
              style={{ animationDelay: `${i * 0.06}s`, '--feature-color': f.color }}
            >
              <div className="feature-icon-wrap">
                <f.icon />
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <span className="feature-arrow"><HiOutlineArrowRight /></span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
