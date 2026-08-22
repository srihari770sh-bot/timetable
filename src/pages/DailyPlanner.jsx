import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineCheckCircle, HiOutlineClock, HiOutlineArchiveBox, HiOutlineBell } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, PRIORITIES } from '../utils/helpers';
import './DailyPlanner.css';

export default function DailyPlanner({ toast, notif }) {
  const today = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [tasks, setTasks] = useLocalStorage('sp_tasks', []);
  const [archivedTasks, setArchivedTasks] = useLocalStorage('sp_archived_tasks', []);
  const [showForm, setShowForm] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [priority, setPriority] = useState('medium');
  const [duration, setDuration] = useState('60');
  const [dueDate, setDueDate] = useState('');
  const [recurrence, setRecurrence] = useState('none');
  const [reminderOffset, setReminderOffset] = useState('0');

  const dayTasks = tasks.filter(t => {
    const isSkipped = t.skippedDates && t.skippedDates.includes(selectedDate);
    if (isSkipped) return false;

    if (t.recurrence === 'daily') return t.date <= selectedDate;
    if (t.recurrence === 'weekly') {
      const startObj = new Date(t.date);
      const currObj = new Date(selectedDate);
      return t.date <= selectedDate && startObj.getDay() === currObj.getDay();
    }
    if (t.recurrence === 'monthly') {
      const startObj = new Date(t.date);
      const currObj = new Date(selectedDate);
      return t.date <= selectedDate && startObj.getDate() === currObj.getDate();
    }
    return t.date === selectedDate;
  }).sort((a, b) => a.time.localeCompare(b.time)).map(t => {
    if (t.recurrence && t.recurrence !== 'none') {
      const isCompletedToday = t.completedDates && t.completedDates.includes(selectedDate);
      return { ...t, completed: !!isCompletedToday, originalCompleted: t.completed };
    }
    return t;
  });
  const completed = dayTasks.filter(t => t.completed).length;
  const dayArchived = archivedTasks.filter(t => t.date === selectedDate);

  const addTask = () => {
    if (!title.trim()) return;
    const task = {
      id: generateId(),
      title: title.trim(),
      date: selectedDate,
      time,
      priority,
      duration: parseInt(duration),
      dueDate: dueDate || selectedDate,
      recurrence,
      reminderOffset: parseInt(reminderOffset),
      completed: false,
      completedDates: [],
      skippedDates: [],
      createdAt: new Date().toISOString()
    };
    setTasks([...tasks, task]);

    if (parseInt(reminderOffset) > 0 && notif) {
      const targetDate = new Date(`${selectedDate}T${time}`);
      const remindAt = new Date(targetDate.getTime() - parseInt(reminderOffset) * 60000);
      if (remindAt > new Date()) {
        notif.scheduleReminder(`${task.id}-${selectedDate}`, task.title, remindAt.toISOString());
      }
    }

    setTitle(''); setDueDate(''); setRecurrence('none'); setReminderOffset('0'); setShowForm(false);
    toast?.success('Task added!');
  };

  const toggleTask = (id) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        if (t.recurrence && t.recurrence !== 'none') {
          const dates = t.completedDates || [];
          const isCompletedToday = dates.includes(selectedDate);
          return {
            ...t,
            completedDates: isCompletedToday 
              ? dates.filter(d => d !== selectedDate)
              : [...dates, selectedDate]
          };
        }
        return { ...t, completed: !t.completed };
      }
      return t;
    }));
  };

  const deleteTask = (id) => {
    const task = tasks.find(t => t.id === id);
    if (task && task.recurrence && task.recurrence !== 'none') {
      setTasks(tasks.map(t => t.id === id ? { ...t, skippedDates: [...(t.skippedDates || []), selectedDate] } : t));
      toast?.success('Occurrence skipped for today');
    } else {
      setTasks(tasks.filter(t => t.id !== id));
      toast?.success('Task deleted');
    }
  };

  const archiveTask = (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    setArchivedTasks([...archivedTasks, { ...task, archivedAt: new Date().toISOString() }]);
    setTasks(tasks.filter(t => t.id !== id));
    toast?.info('Task archived');
  };

  const restoreTask = (id) => {
    const task = archivedTasks.find(t => t.id === id);
    if (!task) return;
    const { archivedAt, ...restored } = task;
    setTasks([...tasks, restored]);
    setArchivedTasks(archivedTasks.filter(t => t.id !== id));
    toast?.success('Task restored');
  };

  const deleteArchivedTask = (id) => {
    setArchivedTasks(archivedTasks.filter(t => t.id !== id));
    toast?.info('Archived task deleted');
  };

  return (
    <div className="daily-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Planner</h1>
          <p className="page-subtitle">Plan your day, one task at a time</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <HiOutlinePlus /> Add Task
        </button>
      </div>

      {/* Date Picker & Stats */}
      <div className="daily-controls">
        <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="date-input" />
        <div className="daily-stat-pills">
          <span className="pill">{dayTasks.length} tasks</span>
          <span className="pill pill-success">{completed} done</span>
          {dayTasks.length > 0 && (
            <span className="pill pill-accent">{Math.round((completed / dayTasks.length) * 100)}%</span>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {dayTasks.length > 0 && (
        <div className="progress-bar" style={{ marginBottom: 24 }}>
          <div className="progress-bar-fill" style={{ width: `${(completed / dayTasks.length) * 100}%` }} />
        </div>
      )}

      {/* Add Task Form */}
      {showForm && (
        <div className="card task-form animate-scale-in">
          <div className="form-row">
            <input placeholder="What do you need to do?" value={title} onChange={e => setTitle(e.target.value)} autoFocus onKeyDown={e => e.key === 'Enter' && addTask()} />
          </div>
          <div className="form-row form-row-cols">
            <input type="time" value={time} onChange={e => setTime(e.target.value)} />
            <select value={priority} onChange={e => setPriority(e.target.value)}>
              <option value="high">🔴 High</option>
              <option value="medium">🟡 Medium</option>
              <option value="low">🟢 Low</option>
            </select>
            <input type="number" placeholder="Duration (min)" value={duration} onChange={e => setDuration(e.target.value)} min="5" max="480" />
          </div>
          <div className="form-row form-row-cols" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '12px' }}>
            <div className="form-field">
              <label className="form-label">📅 Due Date</label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
            <div className="form-field">
              <label className="form-label">🔁 Recurrence</label>
              <select value={recurrence} onChange={e => setRecurrence(e.target.value)}>
                <option value="none">Once</option>
                <option value="daily">Every Day</option>
                <option value="weekly">Every Week</option>
                <option value="monthly">Every Month</option>
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">🔔 Reminder</label>
              <select value={reminderOffset} onChange={e => setReminderOffset(e.target.value)}>
                <option value="0">None</option>
                <option value="5">5 min before</option>
                <option value="10">10 min before</option>
                <option value="15">15 min before</option>
                <option value="30">30 min before</option>
                <option value="60">1 hour before</option>
              </select>
            </div>
            <button className="btn btn-primary" onClick={addTask} style={{ alignSelf: 'flex-end', height: '42px', justifySelf: 'stretch' }}>Add</button>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="daily-timeline">
        {dayTasks.length === 0 ? (
          <div className="empty-state card">
            <HiOutlineClock style={{ fontSize: 48 }} />
            <h3>No tasks planned</h3>
            <p>Click "Add Task" to start planning your day</p>
          </div>
        ) : (
          dayTasks.map(task => (
            <div key={task.id} className={`timeline-item card ${task.completed ? 'completed' : ''}`}>
              <div className="timeline-time">{task.time}</div>
              <div className={`timeline-dot priority-bg-${task.priority}`} />
              <div className="timeline-content">
                <div className="timeline-title">{task.title}</div>
                <div className="timeline-meta">
                  <span className={`badge badge-${task.priority === 'high' ? 'danger' : task.priority === 'medium' ? 'warning' : 'success'}`}>
                    {PRIORITIES[task.priority]?.label}
                  </span>
                  <span className="timeline-duration"><HiOutlineClock /> {task.duration}min</span>
                  {task.dueDate && task.dueDate !== task.date && (
                    <span className="tag">Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                  )}
                  {task.recurrence && task.recurrence !== 'none' && (
                    <span className="tag">🔁 {task.recurrence}</span>
                  )}
                  {task.reminderOffset > 0 && (
                    <span className="tag"><HiOutlineBell /> {task.reminderOffset}min before</span>
                  )}
                </div>
              </div>
              <div className="timeline-actions">
                <button className={`btn btn-icon ${task.completed ? 'active' : ''}`} onClick={() => toggleTask(task.id)} title="Toggle complete">
                  <HiOutlineCheckCircle />
                </button>
                {task.completed && (
                  <button className="btn btn-icon btn-archive" onClick={() => archiveTask(task.id)} title="Archive">
                    <HiOutlineArchiveBox />
                  </button>
                )}
                <button className="btn btn-icon" onClick={() => deleteTask(task.id)} title="Delete"><HiOutlineTrash /></button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Archived Tasks */}
      {dayArchived.length > 0 && (
        <div className="archive-section">
          <button className="archive-toggle-btn" onClick={() => setShowArchived(!showArchived)}>
            <HiOutlineArchiveBox />
            {showArchived ? 'Hide' : 'Show'} Archived
            <span className="archive-count">{dayArchived.length}</span>
          </button>
          {showArchived && (
            <div className="archive-list daily-timeline">
              {dayArchived.map(task => (
                <div key={task.id} className="timeline-item card completed">
                  <div className="timeline-time">{task.time}</div>
                  <div className={`timeline-dot priority-bg-${task.priority}`} />
                  <div className="timeline-content">
                    <div className="timeline-title">{task.title}</div>
                    <div className="timeline-meta">
                      <span className="tag">Archived</span>
                    </div>
                  </div>
                  <div className="timeline-actions">
                    <button className="btn btn-icon" onClick={() => restoreTask(task.id)} title="Restore">
                      <HiOutlinePlus />
                    </button>
                    <button className="btn btn-icon" onClick={() => deleteArchivedTask(task.id)} title="Delete">
                      <HiOutlineTrash />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
