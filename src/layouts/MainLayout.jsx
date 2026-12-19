import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  HiOutlineHome, HiOutlineSquares2X2, HiOutlineCalendarDays, HiOutlineTableCells,
  HiOutlineCalendar, HiOutlineClipboardDocumentList, HiOutlineFlag,
  HiOutlineSparkles, HiOutlineClock, HiOutlineAcademicCap, HiOutlineDocumentText,
  HiOutlineChartBarSquare, HiOutlineCog6Tooth, HiOutlineQuestionMarkCircle,
  HiOutlineMagnifyingGlass, HiOutlineBell, HiOutlineBars3, HiOutlineFolder,
  HiChevronLeft, HiChevronRight, HiOutlineTrash, HiOutlineCheckCircle
} from 'react-icons/hi2';
import { HiFire } from 'react-icons/hi2';
import SearchModal from '../components/SearchModal';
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
      { path: '/documents', icon: HiOutlineFolder, label: 'Document Organizer' },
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

export default function MainLayout({ children, userName, userAvatar, streak, notifications = [], onDismissNotification, onMarkAllRead, onClearAll }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const location = useLocation();

  // Close notif panel on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close notif panel on route change
  useEffect(() => { setNotifOpen(false); }, [location.pathname]);

  // Ctrl+K to open search
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="app-layout">
      {/* Search Modal */}
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Sidebar Overlay (mobile) */}
      <div
        className={`sidebar-overlay ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <img src={`${import.meta.env.BASE_URL}logo.png`} className="sidebar-logo" alt="StudyFlow" />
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

          <div className="topbar-search" onClick={() => setSearchOpen(true)} style={{ cursor: 'pointer' }}>
            <HiOutlineMagnifyingGlass className="topbar-search-icon" />
            <input type="text" placeholder="Search anything... (Ctrl+K)" readOnly style={{ cursor: 'pointer' }} />
          </div>

          <div className="topbar-actions">
            {streak > 0 && (
              <div className="topbar-streak">
                <HiFire /> {streak} day streak
              </div>
            )}

            {/* Notification Bell */}
            <div className="notif-wrapper" ref={notifRef}>
              <button className="topbar-btn" title="Notifications" onClick={() => setNotifOpen(!notifOpen)}>
                <HiOutlineBell />
                {unreadCount > 0 && <span className="notification-dot" />}
              </button>

              {/* Notification Panel */}
              {notifOpen && (
                <div className="notif-panel">
                  <div className="notif-panel-header">
                    <h4>Notifications</h4>
                    <div className="notif-panel-actions">
                      {unreadCount > 0 && (
                        <button className="btn btn-sm btn-ghost" onClick={onMarkAllRead}>Mark all read</button>
                      )}
                      {notifications.length > 0 && (
                        <button className="btn btn-sm btn-ghost" onClick={onClearAll}>Clear all</button>
                      )}
                    </div>
                  </div>
                  <div className="notif-panel-list">
                    {notifications.length === 0 ? (
                      <div className="notif-empty">
                        <HiOutlineBell style={{ fontSize: 28, opacity: 0.4 }} />
                        <p>No notifications</p>
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={`notif-item ${n.read ? 'read' : ''}`}>
                          <div className="notif-item-dot" />
                          <div className="notif-item-content">
                            <div className="notif-item-title">{n.title}</div>
                            <div className="notif-item-time">{new Date(n.time).toLocaleString()}</div>
                          </div>
                          <button className="btn btn-icon btn-sm" onClick={() => onDismissNotification?.(n.id)} title="Dismiss">
                            <HiOutlineTrash />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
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
