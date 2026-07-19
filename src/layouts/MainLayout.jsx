import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  HiOutlineHome, HiOutlineSquares2X2, HiOutlineCalendarDays, HiOutlineTableCells,
  HiOutlineCalendar, HiOutlineClipboardDocumentList, HiOutlineFlag,
  HiOutlineSparkles, HiOutlineClock, HiOutlineAcademicCap, HiOutlineDocumentText,
  HiOutlineChartBarSquare, HiOutlineCog6Tooth, HiOutlineQuestionMarkCircle,
  HiOutlineMagnifyingGlass, HiOutlineBell, HiOutlineBars3,
  HiChevronLeft, HiChevronRight
} from 'react-icons/hi2';
import { HiFire } from 'react-icons/hi2';
import '../styles/layout.css';

const navSections = [
  {
    title: 'Overview',
    items: [
      { path: '/', icon: HiOutlineHome, label: 'Home' },
      { path: '/dashboard', icon: HiOutlineSquares2X2, label: 'Dashboard' },
    ]
  },
  {
    title: 'Planners',
    items: [
      { path: '/daily-planner', icon: HiOutlineCalendarDays, label: 'Daily Planner' },
      { path: '/weekly-timetable', icon: HiOutlineTableCells, label: 'Weekly Timetable' },
      { path: '/monthly-planner', icon: HiOutlineCalendar, label: 'Monthly Planner' },
      { path: '/exam-planner', icon: HiOutlineAcademicCap, label: 'Exam Planner' },
    ]
  },
  {
    title: 'Trackers',
    items: [
      { path: '/assignments', icon: HiOutlineClipboardDocumentList, label: 'Assignments' },
      { path: '/goals', icon: HiOutlineFlag, label: 'Goal Tracker' },
      { path: '/habits', icon: HiOutlineSparkles, label: 'Habit Tracker' },
    ]
  },
  {
    title: 'Tools',
    items: [
      { path: '/timer', icon: HiOutlineClock, label: 'Study Timer' },
      { path: '/notes', icon: HiOutlineDocumentText, label: 'Notes' },
      { path: '/analytics', icon: HiOutlineChartBarSquare, label: 'Analytics' },
    ]
  },
  {
    title: 'System',
    items: [
      { path: '/settings', icon: HiOutlineCog6Tooth, label: 'Settings' },
      { path: '/help', icon: HiOutlineQuestionMarkCircle, label: 'Help' },
    ]
  },
];

export default function MainLayout({ children, userName, userAvatar, streak }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="app-layout">
      {/* Sidebar Overlay (mobile) */}
      <div
        className={`sidebar-overlay ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">SP</div>
          <span className="sidebar-brand">StudyFlow</span>
        </div>

        <button
          className="sidebar-toggle"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <HiChevronRight /> : <HiChevronLeft />}
        </button>

        <nav className="sidebar-nav">
          {navSections.map(section => (
            <div key={section.title}>
              <div className="sidebar-section-title">{section.title}</div>
              {section.items.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                  end={item.path === '/'}
                >
                  <span className="nav-icon"><item.icon /></span>
                  <span className="nav-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {userAvatar ? (
                <img src={userAvatar} alt={userName} />
              ) : (
                (userName || 'S')[0].toUpperCase()
              )}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{userName || 'Student'}</div>
              <div className="sidebar-user-role">Productivity Pro</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`main-content ${collapsed ? 'collapsed' : ''}`}>
        {/* Top Bar */}
        <header className="topbar">
          <button className="mobile-menu-btn" onClick={() => setMobileOpen(true)}>
            <HiOutlineBars3 />
          </button>

          <div className="topbar-search">
            <HiOutlineMagnifyingGlass className="topbar-search-icon" />
            <input type="text" placeholder="Search anything... (Ctrl+K)" readOnly />
          </div>

          <div className="topbar-actions">
            {streak > 0 && (
              <div className="topbar-streak">
                <HiFire /> {streak} day streak
              </div>
            )}
            <button className="topbar-btn" title="Notifications">
              <HiOutlineBell />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-content page-enter">
          {children}
        </main>
      </div>
    </div>
  );
}
