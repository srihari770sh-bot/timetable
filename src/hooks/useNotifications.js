import { useState, useEffect, useCallback, useRef } from 'react';

const logoUrl = `${import.meta.env.BASE_URL}logo.png`;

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
          icon: logoUrl,
          badge: logoUrl,
        });
      } catch { /* silent fail for unsupported environments */ }
    }

    return notif.id;
  }, [setNotifications]);

  // Add test notification
  const testNotification = useCallback(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification("Test Notification", {
          body: "Your notifications are working correctly!",
          icon: logoUrl,
          badge: logoUrl,
        });
        addNotification("System check", "Test notification sent successfully");
      } catch (e) {
        console.error(e);
      }
    } else {
      alert("Please enable notification permissions first.");
    }
  }, [addNotification]);

  // Polling for reminders
  useEffect(() => {
    const checkReminders = () => {
      try {
        const tasks = JSON.parse(localStorage.getItem('sp_tasks') || '[]');
        const notified = JSON.parse(localStorage.getItem('sp_notified_reminders') || '[]');
        let newNotified = [...notified];
        let hasChanges = false;
        
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];

        tasks.forEach(task => {
          if (task.reminderOffset > 0) {
            const isCompletedToday = task.completedDates ? task.completedDates.includes(todayStr) : task.completed;
            const isSkippedToday = task.skippedDates && task.skippedDates.includes(todayStr);
            if (isCompletedToday || isSkippedToday) return;

            let appliesToday = false;
            if (task.recurrence === 'daily') appliesToday = task.date <= todayStr;
            else if (task.recurrence === 'weekly') {
              appliesToday = task.date <= todayStr && new Date(task.date).getDay() === now.getDay();
            } else if (task.recurrence === 'monthly') {
              appliesToday = task.date <= todayStr && new Date(task.date).getDate() === now.getDate();
            } else {
              appliesToday = task.date === todayStr;
            }

            if (appliesToday) {
              const targetDate = new Date(`${todayStr}T${task.time}`);
              const remindAt = new Date(targetDate.getTime() - task.reminderOffset * 60000);
              const reminderId = `${task.id}-${todayStr}`;

              // Trigger if we are past the reminder time but haven't triggered it yet
              if (now >= remindAt && !newNotified.includes(reminderId)) {
                // Check that the task itself wasn't hours ago (limit to a 2 hour window to avoid night bombardments if left open)
                if ((now.getTime() - remindAt.getTime()) < 2 * 60 * 60 * 1000) {
                  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                    try {
                      new Notification(`⏰ Reminder: ${task.title}`, {
                        body: 'This task is coming up!',
                        icon: logoUrl
                      });
                    } catch (e) {}
                  }
                  addNotification(`⏰ Reminder: ${task.title}`, `This task is coming up!`);
                }
                newNotified.push(reminderId);
                hasChanges = true;
              }
            }
          }
        });

        // Also handle assignments if they have reminders
        const assignments = JSON.parse(localStorage.getItem('sp_assignments') || '[]');
        assignments.forEach(a => {
           // similar logic could be implemented if assignment had reminders, but omitting here for brevity
           // keep existing compatibility if needed:
           if (a.reminderTime && !a.completed) {
              const remindAt = new Date(a.reminderTime);
              const reminderId = `a-${a.id}`;
              if (remindAt <= now && !newNotified.includes(reminderId)) {
                 if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                    try { new Notification(`⏰ Assignment Reminder: ${a.title}`, {icon: logoUrl}); } catch(e){}
                 }
                 addNotification(`⏰ Reminder: ${a.title}`, `Assignment due soon!`);
                 newNotified.push(reminderId);
                 hasChanges = true;
              }
           }
        });

        if (hasChanges) {
          localStorage.setItem('sp_notified_reminders', JSON.stringify(newNotified));
        }
      } catch (err) {
        console.error("Reminder check failed", err);
      }
    };

    const interval = setInterval(checkReminders, 15000);
    checkReminders(); // check immediately on mount
    
    return () => clearInterval(interval);
  }, [addNotification]);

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
    testNotification,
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
