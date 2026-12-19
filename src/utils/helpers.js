/**
 * Storage utilities — export/import JSON, download helpers
 */

// Export all app data as JSON file
export function exportAllData() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('sp_')) {
      try {
        data[key] = JSON.parse(localStorage.getItem(key));
      } catch {
        data[key] = localStorage.getItem(key);
      }
    }
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `student-planner-backup-${formatDate(new Date())}.json`);
}

// Import JSON backup
export function importData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          throw new Error('Backup must contain a JSON object');
        }
        const invalidKey = Object.keys(data).find(key => !key.startsWith('sp_'));
        if (invalidKey) throw new Error(`Invalid backup key: ${invalidKey}`);
        Object.entries(data).forEach(([key, value]) => {
          localStorage.setItem(key, JSON.stringify(value));
        });
        resolve(Object.keys(data).length);
      } catch (err) {
        reject(new Error('Invalid JSON file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

// Download a blob as a file
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Format a date as YYYY-MM-DD
export function formatDate(date) {
  return date.toISOString().split('T')[0];
}

// Format time as HH:MM
export function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

// Generate unique ID
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// Activity history helper shared by trackers
export function logActivity(type, name, options = {}) {
  try {
    const raw = localStorage.getItem('sp_activity_history');
    const history = raw ? JSON.parse(raw) : [];
    history.unshift({
      id: generateId(),
      type,
      name,
      previousValue: options.previousValue ?? null,
      updatedValue: options.updatedValue ?? null,
      relatedId: options.relatedId ?? null,
      relatedName: options.relatedName ?? null,
      timestamp: new Date().toISOString()
    });
    localStorage.setItem('sp_activity_history', JSON.stringify(history.slice(0, 500)));
  } catch {
    // Activity logging must never block the primary action.
  }
}

// Move an item to a tracker-specific Recently Deleted collection
export function moveToRecentlyDeleted(key, item) {
  try {
    const raw = localStorage.getItem(key);
    const deleted = raw ? JSON.parse(raw) : [];
    deleted.unshift({ ...item, deletedAt: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(deleted));
  } catch {
    throw new Error('Could not update Recently Deleted');
  }
}

// Get greeting based on time of day
export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

// Get day name
export function getDayName(date) {
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

// Get short day name
export function getShortDayName(date) {
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

// Format relative time
export function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

// Get days in month
export function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

// Get first day of month (0 = Sunday)
export function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

// Check if two dates are the same day
export function isSameDay(d1, d2) {
  return d1.getFullYear() === d2.getFullYear() &&
         d1.getMonth() === d2.getMonth() &&
         d1.getDate() === d2.getDate();
}

// Priority config
export const PRIORITIES = {
  high:   { label: 'High',   color: '#ef4444', bg: '#fee2e2' },
  medium: { label: 'Medium', color: '#f59e0b', bg: '#fef3c7' },
  low:    { label: 'Low',    color: '#10b981', bg: '#d1fae5' },
};

// Subject color palette
export const SUBJECT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b',
  '#10b981', '#06b6d4', '#3b82f6', '#f97316', '#84cc16',
  '#14b8a6', '#a855f7', '#e11d48', '#0ea5e9', '#22c55e',
];

// Time slots for timetable
export const TIME_SLOTS = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30',
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
  '21:00', '21:30', '22:00', '22:30', '23:00',
];

export const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
