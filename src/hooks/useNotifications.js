import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom hook for managing notifications with browser Notification API.
 * Stores notification history in localStorage.
 * Schedules reminders using setTimeout.
 */
export function useNotifications() {
  const [notifications, setNotifications] = useNotifStorage('sp_notifications', []);
  const [permission, setPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  );
  const timersRef = useRef({});

  // Request permission
  const requestPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') return 'denied';
    if (Notification.permission === 'granted') {
      setPermission('granted');
      return 'granted';
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    return result;
  }, []);

  // Add a notification to history
  const addNotification = useCallback((title, body = '') => {
    const notif = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 6),
      title,
      body,
      time: new Date().toISOString(),
      read: false,
    };
    setNotifications(prev => [notif, ...prev]);

    // Show browser notification
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/logo.png',
          badge: '/logo.png',
        });
      } catch { /* silent fail for unsupported environments */ }
    }

    return notif.id;
  }, [setNotifications]);

  // Schedule a reminder
  const scheduleReminder = useCallback((id, title, reminderTime) => {
    const delay = new Date(reminderTime).getTime() - Date.now();
    if (delay <= 0) return; // Already passed

    // Clear existing timer for this id
    if (timersRef.current[id]) clearTimeout(timersRef.current[id]);

    timersRef.current[id] = setTimeout(() => {
      addNotification(`⏰ Reminder: ${title}`, `This task is due now!`);
      delete timersRef.current[id];
    }, delay);
  }, [addNotification]);

  // Reschedule all pending reminders on mount
  useEffect(() => {
    try {
      // Check tasks for reminders
      const tasks = JSON.parse(localStorage.getItem('sp_tasks') || '[]');
      tasks.forEach(task => {
        if (task.reminderTime && !task.completed) {
          const delay = new Date(task.reminderTime).getTime() - Date.now();
          if (delay > 0) {
            scheduleReminder(task.id, task.title, task.reminderTime);
          }
        }
      });

      // Check assignments for reminders
      const assignments = JSON.parse(localStorage.getItem('sp_assignments') || '[]');
      assignments.forEach(a => {
        if (a.reminderTime && !a.completed) {
          const delay = new Date(a.reminderTime).getTime() - Date.now();
          if (delay > 0) {
            scheduleReminder(a.id, a.title, a.reminderTime);
          }
        }
      });
    } catch { /* ignore parse errors */ }

    return () => {
      Object.values(timersRef.current).forEach(clearTimeout);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Dismiss notification
  const dismissNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, [setNotifications]);

  // Mark all as read
  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, [setNotifications]);

  // Clear all
  const clearAll = useCallback(() => {
    setNotifications([]);
  }, [setNotifications]);

  return {
    notifications,
    permission,
    requestPermission,
    addNotification,
    scheduleReminder,
    dismissNotification,
    markAllRead,
    clearAll,
  };
}

/** Small helper to persist notification state */
function useNotifStorage(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored !== null ? JSON.parse(stored) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* ignore */ }
  }, [key, value]);

  return [value, setValue];
}

export default useNotifications;
