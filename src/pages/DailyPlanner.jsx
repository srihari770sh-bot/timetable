import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineCheckCircle, HiOutlineClock } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, PRIORITIES } from '../utils/helpers';
import './DailyPlanner.css';

const hours = Array.from({ length: 18 }, (_, i) => {
  const h = i + 6;
  return `${h.toString().padStart(2, '0')}:00`;
});

export default function DailyPlanner({ toast }) {
  const today = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [tasks, setTasks] = useLocalStorage('sp_tasks', []);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [priority, setPriority] = useState('medium');
  const [duration, setDuration] = useState('60');

  const dayTasks = tasks.filter(t => t.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time));
  const completed = dayTasks.filter(t => t.completed).length;

  const addTask = () => {
    if (!title.trim()) return;
    const task = { id: generateId(), title: title.trim(), date: selectedDate, time, priority, duration: parseInt(duration), completed: false, createdAt: new Date().toISOString() };
    setTasks([...tasks, task]);
    setTitle(''); setShowForm(false);
    toast?.success('Task added!');
  };

  const toggleTask = (id) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
    toast?.success('Task deleted');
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
            <button className="btn btn-primary" onClick={addTask}>Add</button>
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
                </div>
              </div>
              <div className="timeline-actions">
                <button className={`btn btn-icon ${task.completed ? 'active' : ''}`} onClick={() => toggleTask(task.id)} title="Toggle complete">
                  <HiOutlineCheckCircle />
                </button>
                <button className="btn btn-icon" onClick={() => deleteTask(task.id)} title="Delete"><HiOutlineTrash /></button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
