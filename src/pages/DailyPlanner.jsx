import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineCheckCircle, HiOutlineClock, HiOutlineArchiveBox, HiOutlineBell, HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlinePencilSquare, HiOutlineDocumentDuplicate, HiOutlineXMark, HiOutlineEllipsisVertical, HiOutlineBookmark } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, PRIORITIES, logActivity, moveToRecentlyDeleted } from '../utils/helpers';
import './DailyPlanner.css';
import { exportObjectListPdf } from '../utils/pdf';
import { HiOutlineArrowDownTray } from 'react-icons/hi2';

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
  const [editTask, setEditTask] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history] = useLocalStorage('sp_activity_history', []);
  const [recentlyDeleted, setRecentlyDeleted] = useLocalStorage('sp_recently_deleted_tasks', []);
  const [openTaskMenu, setOpenTaskMenu] = useState(null);

  const dayTasks = tasks.filter(t => {
    const isSkipped = t.skippedDates && t.skippedDates.includes(selectedDate);
    if (isSkipped) return false;

    return t.date === selectedDate;
  }).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || a.time.localeCompare(b.time)).map(t => {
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
      description: '',
      category: 'General',
      date: selectedDate,
      scheduledDate: selectedDate,
      time,
      priority,
      duration: parseInt(duration),
      dueDate: dueDate || selectedDate,
      recurrence,
      reminderOffset: parseInt(reminderOffset),
      completed: false,
      pinned: false,
      completedDates: [],
      skippedDates: [],
      createdAt: new Date().toISOString()
    };
    setTasks([...tasks, task]);
    logActivity('Task Created', task.title, { relatedId: task.id, relatedName: task.title, updatedValue: selectedDate });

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
        const completed = t.completed !== true;
        logActivity(completed ? 'Task Completed' : 'Task Reopened', t.title, {
          relatedId: t.id,
          relatedName: t.title,
          previousValue: String(t.completed),
          updatedValue: String(completed)
        });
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
        return { ...t, completed };
      }
      return t;
    }));
  };

  const deleteTask = (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    if (!window.confirm(`Move "${task.title}" to Recently Deleted?`)) return;
    moveToRecentlyDeleted('sp_recently_deleted_tasks', task);
    setRecentlyDeleted(JSON.parse(localStorage.getItem('sp_recently_deleted_tasks') || '[]'));
    setTasks(tasks.filter(t => t.id !== id));
    logActivity('Task Deleted', task.title, { relatedId: task.id, relatedName: task.title });
    toast?.success('Task moved to Recently Deleted');
  };

  const archiveTask = (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    setArchivedTasks([...archivedTasks, { ...task, archivedAt: new Date().toISOString() }]);
    setTasks(tasks.filter(t => t.id !== id));
    setOpenTaskMenu(null);
    toast?.info('Task archived');
  };

  const togglePinned = (task) => {
    setTasks(tasks.map(item => item.id === task.id ? { ...item, pinned: !item.pinned } : item));
    setOpenTaskMenu(null);
    toast?.success(task.pinned ? 'Task unpinned' : 'Task pinned');
  };

  const restoreTask = (id) => {
    const task = archivedTasks.find(t => t.id === id);
    if (!task) return;
    const { archivedAt, ...restored } = task;
    setTasks([...tasks, restored]);
    setArchivedTasks(archivedTasks.filter(t => t.id !== id));
    toast?.success('Task restored');
  };

  const saveEdit = () => {
    if (!editTask?.title?.trim()) return;
    setTasks(tasks.map(t => t.id === editTask.id ? {
      ...t,
      ...editTask,
      title: editTask.title.trim(),
      date: editTask.date,
      scheduledDate: editTask.date
    } : t));
    logActivity('Task Edited', editTask.title, {
      relatedId: editTask.id,
      relatedName: editTask.title,
      updatedValue: `Scheduled ${editTask.date}`
    });
    setEditTask(null);
    toast?.success('Task updated');
  };

  const duplicateTask = (task) => {
    const copy = { ...task, id: generateId(), title: `${task.title} (copy)`, completed: false, createdAt: new Date().toISOString() };
    setTasks([...tasks, copy]);
    logActivity('Task Created', copy.title, { relatedId: copy.id, relatedName: copy.title, updatedValue: copy.date });
    toast?.success('Task duplicated');
  };

  const restoreDeletedTask = (id) => {
    const item = recentlyDeleted.find(t => t.id === id);
    if (!item) return;
    const { deletedAt, ...restored } = item;
    setTasks([...tasks, restored]);
    setRecentlyDeleted(recentlyDeleted.filter(t => t.id !== id));
    logActivity('Task Restored', restored.title, { relatedId: restored.id, relatedName: restored.title });
    toast?.success('Task restored');
  };

  const permanentlyDeleteTask = (id) => {
    if (!window.confirm('Permanently delete this task? This cannot be undone.')) return;
    setRecentlyDeleted(recentlyDeleted.filter(t => t.id !== id));
    toast?.info('Task permanently deleted');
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
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => exportObjectListPdf(`Daily Schedule — ${selectedDate}`, dayTasks.map(t => `${t.time} — ${t.title} — ${t.completed ? 'Completed' : 'Pending'} — ${t.priority} priority`), `daily-schedule-${selectedDate}.pdf`)}><HiOutlineArrowDownTray /> Export PDF</button>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            <HiOutlinePlus /> Add Task
          </button>
        </div>
      </div>

      {/* Date Picker & Stats */}
      <div className="daily-controls">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => {
            const d = new Date(`${selectedDate}T12:00:00`); d.setDate(d.getDate() - 1); setSelectedDate(d.toISOString().split('T')[0]);
          }}><HiOutlineChevronLeft /> Previous</button>
          <button className="btn btn-ghost" onClick={() => setSelectedDate(today)}>Today</button>
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="date-input" />
          <button className="btn btn-secondary" onClick={() => {
            const d = new Date(`${selectedDate}T12:00:00`); d.setDate(d.getDate() + 1); setSelectedDate(d.toISOString().split('T')[0]);
          }}>Next <HiOutlineChevronRight /></button>
        </div>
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
                <div className="timeline-title">{task.pinned && <HiOutlineBookmark aria-label="Pinned" />} {task.title}</div>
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
                <button className="btn btn-icon" onClick={() => setEditTask({ ...task })} title="Edit"><HiOutlinePencilSquare /></button>
                <button className="btn btn-icon" onClick={() => duplicateTask(task)} title="Duplicate"><HiOutlineDocumentDuplicate /></button>
                <button className={`btn btn-icon ${task.completed ? 'active' : ''}`} onClick={() => toggleTask(task.id)} title="Toggle complete">
                  <HiOutlineCheckCircle />
                </button>
                <button className="btn btn-icon" onClick={() => deleteTask(task.id)} title="Delete"><HiOutlineTrash /></button>
                <div className="task-more-wrap">
                  <button className="btn btn-icon" onClick={() => setOpenTaskMenu(openTaskMenu === task.id ? null : task.id)} title="More task options" aria-expanded={openTaskMenu === task.id}><HiOutlineEllipsisVertical /></button>
                  {openTaskMenu === task.id && (
                    <div className="task-more-menu">
                      <button type="button" onClick={() => togglePinned(task)}><HiOutlineBookmark /> {task.pinned ? 'Unpin task' : 'Pin task'}</button>
                      <button type="button" onClick={() => archiveTask(task.id)}><HiOutlineArchiveBox /> Archive task</button>
                    </div>
                  )}
                </div>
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

          <div className="card" style={{ marginTop: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3>Recently Deleted</h3>
              <span className="tag">{recentlyDeleted.length}</span>
            </div>
            {recentlyDeleted.length === 0 ? (
              <p style={{ color: 'var(--text-tertiary)' }}>No recently deleted tasks</p>
            ) : recentlyDeleted.map(task => (
              <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--border)' }}>
                <div><strong>{task.title}</strong><div className="tag">{task.date}</div></div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => restoreDeletedTask(task.id)}>Restore</button>
                  <button className="btn btn-danger btn-sm" onClick={() => permanentlyDeleteTask(task.id)}>Delete forever</button>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <button className="btn btn-ghost" onClick={() => setShowHistory(!showHistory)}>
              <HiOutlineArchiveBox /> {showHistory ? 'Hide' : 'Show'} History
            </button>
            {showHistory && (
              <div style={{ marginTop: 12 }}>
                {history.filter(h => h.type?.toLowerCase().includes('task')).slice(0, 30).map(h => (
                  <div key={h.id} style={{ padding: '10px 0', borderTop: '1px solid var(--border)' }}>
                    <strong>{h.name}</strong>
                    <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)' }}>
                      {h.type} · {new Date(h.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {editTask && (
            <div className="modal-overlay" onClick={() => setEditTask(null)}>
              <div className="modal animate-scale-in" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Edit Task</h2>
                  <button className="btn btn-icon" onClick={() => setEditTask(null)}><HiOutlineXMark /></button>
                </div>
                <div className="modal-body">
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label>Task name</label>
                    <input value={editTask.title} onChange={e => setEditTask({ ...editTask, title: e.target.value })} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label>Description</label>
                    <textarea value={editTask.description || ''} onChange={e => setEditTask({ ...editTask, description: e.target.value })} />
                  </div>
                  <div className="form-grid">
                    <div className="form-group"><label>Scheduled date</label><input type="date" value={editTask.date} onChange={e => setEditTask({ ...editTask, date: e.target.value })} /></div>
                    <div className="form-group"><label>Due date</label><input type="date" value={editTask.dueDate || ''} onChange={e => setEditTask({ ...editTask, dueDate: e.target.value })} /></div>
                    <div className="form-group"><label>Priority</label><select value={editTask.priority} onChange={e => setEditTask({ ...editTask, priority: e.target.value })}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></div>
                    <div className="form-group"><label>Estimated time</label><input type="number" min="5" value={editTask.duration || 60} onChange={e => setEditTask({ ...editTask, duration: parseInt(e.target.value) })} /></div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button className="btn btn-secondary" onClick={() => setEditTask(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveEdit}>Save Changes</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
