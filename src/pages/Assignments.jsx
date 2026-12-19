import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineCheckCircle, HiOutlineMagnifyingGlass, HiOutlineArchiveBox, HiOutlineBell } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, PRIORITIES, logActivity, moveToRecentlyDeleted } from '../utils/helpers';
import './Assignments.css';
import { exportObjectListPdf } from '../utils/pdf';
import { HiOutlineArrowDownTray } from 'react-icons/hi2';

const CATEGORIES = ['Math', 'Science', 'English', 'History', 'Programming', 'Other'];

export default function Assignments({ toast, notif }) {
  const [assignments, setAssignments] = useLocalStorage('sp_assignments', []);
  const [archivedAssignments, setArchivedAssignments] = useLocalStorage('sp_archived_assignments', []);
  const [showForm, setShowForm] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('medium');
  const [category, setCategory] = useState('Other');
  const [estTime, setEstTime] = useState('60');
  const [tags, setTags] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [editAssignment, setEditAssignment] = useState(null);
  const [recentlyDeleted, setRecentlyDeleted] = useLocalStorage('sp_recently_deleted_assignments', []);

  const addAssignment = () => {
    if (!title.trim()) return;
    const a = {
      id: generateId(), title: title.trim(), description: desc, dueDate, priority, category,
      estimatedTime: parseInt(estTime), tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      completed: false, progress: 0, reminderTime: reminderTime || '', createdAt: new Date().toISOString()
    };
    setAssignments([...assignments, a]);
    logActivity('Assignment Added', a.title, { relatedId: a.id, relatedName: a.title, updatedValue: a.dueDate });

    // Schedule notification if reminder time is set
    if (reminderTime && notif) {
      notif.scheduleReminder(a.id, a.title, reminderTime);
    }

    setTitle(''); setDesc(''); setDueDate(''); setTags(''); setReminderTime(''); setShowForm(false);
    toast?.success('Assignment added!');
  };

  const toggleComplete = (id) => {
    setAssignments(assignments.map(a => a.id === id ? { ...a, completed: !a.completed, progress: a.completed ? a.progress : 100 } : a));
  };

  const deleteAssignment = (id) => {
    const assignment = assignments.find(a => a.id === id);
    if (!assignment || !window.confirm(`Move "${assignment.title}" to Recently Deleted?`)) return;
    moveToRecentlyDeleted('sp_recently_deleted_assignments', assignment);
    setRecentlyDeleted(JSON.parse(localStorage.getItem('sp_recently_deleted_assignments') || '[]'));
    setAssignments(assignments.filter(a => a.id !== id));
    logActivity('Assignment Deleted', assignment.title, { relatedId: assignment.id, relatedName: assignment.title });
    toast?.success('Assignment deleted');
  };

  const updateProgress = (id, progress) => {
    setAssignments(assignments.map(a => a.id === id ? { ...a, progress: parseInt(progress) } : a));
  };

  const archiveAssignment = (id) => {
    const a = assignments.find(x => x.id === id);
    if (!a) return;
    setArchivedAssignments([...archivedAssignments, { ...a, archivedAt: new Date().toISOString() }]);
    setAssignments(assignments.filter(x => x.id !== id));
    toast?.info('Assignment archived');
  };

  const restoreAssignment = (id) => {
    const a = archivedAssignments.find(x => x.id === id);
    if (!a) return;
    const { archivedAt, ...restored } = a;
    setAssignments([...assignments, restored]);
    setArchivedAssignments(archivedAssignments.filter(x => x.id !== id));
    toast?.success('Assignment restored');
  };

  const deleteArchivedAssignment = (id) => {
    if (!window.confirm('Permanently delete this archived assignment?')) return;
    setArchivedAssignments(archivedAssignments.filter(x => x.id !== id));
    toast?.info('Archived assignment deleted');
  };

  const saveAssignmentEdit = () => {
    if (!editAssignment?.title?.trim()) return;
    setAssignments(assignments.map(a => a.id === editAssignment.id ? {
      ...a,
      ...editAssignment,
      title: editAssignment.title.trim()
    } : a));
    logActivity('Assignment Edited', editAssignment.title, { relatedId: editAssignment.id, relatedName: editAssignment.title, updatedValue: editAssignment.dueDate });
    setEditAssignment(null);
    toast?.success('Assignment updated');
  };

  const restoreDeletedAssignment = (id) => {
    const assignment = recentlyDeleted.find(a => a.id === id);
    if (!assignment) return;
    const { deletedAt, ...restored } = assignment;
    setAssignments([...assignments, restored]);
    setRecentlyDeleted(recentlyDeleted.filter(a => a.id !== id));
    logActivity('Assignment Added', restored.title, { relatedId: restored.id, relatedName: restored.title, updatedValue: 'Restored' });
    toast?.success('Assignment restored');
  };

  let filtered = [...assignments];
  if (search) filtered = filtered.filter(a => a.title.toLowerCase().includes(search.toLowerCase()));
  if (filterPriority !== 'all') filtered = filtered.filter(a => a.priority === filterPriority);
  if (filterStatus === 'pending') filtered = filtered.filter(a => !a.completed);
  if (filterStatus === 'done') filtered = filtered.filter(a => a.completed);
  filtered.sort((a, b) => new Date(a.dueDate || '9999') - new Date(b.dueDate || '9999'));

  const completedCount = assignments.filter(a => a.completed).length;
  const totalPct = assignments.length ? Math.round((completedCount / assignments.length) * 100) : 0;

  return (
    <div className="assignments-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Assignment Tracker</h1>
          <p className="page-subtitle">Track all your assignments and homework</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => exportObjectListPdf('Assignment Report', assignments.map(a => `${a.title} — ${a.category} — Due ${a.dueDate || 'Not set'} — ${a.completed ? 'Completed' : 'Pending'}`), 'assignment-report.pdf')}><HiOutlineArrowDownTray /> Export PDF</button>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><HiOutlinePlus /> New Assignment</button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="assign-stats">
        <div className="pill">{assignments.length} total</div>
        <div className="pill pill-success">{completedCount} done</div>
        <div className="pill pill-accent">{totalPct}% complete</div>
      </div>

      {/* Progress */}
      {assignments.length > 0 && (
        <div className="progress-bar" style={{ marginBottom: 20 }}>
          <div className="progress-bar-fill" style={{ width: `${totalPct}%` }} />
        </div>
      )}

      {/* Search & Filters */}
      <div className="assign-filters">
        <div className="topbar-search" style={{ maxWidth: 300 }}>
          <HiOutlineMagnifyingGlass className="topbar-search-icon" />
          <input placeholder="Search assignments..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} style={{ width: 'auto' }}>
          <option value="all">All Priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 'auto' }}>
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="done">Completed</option>
        </select>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="card assign-form animate-scale-in">
          <h3 style={{ marginBottom: 16 }}>New Assignment</h3>
          <div className="form-grid">
            <div className="form-group full">
              <label>Title *</label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Assignment title" />
            </div>
            <div className="form-group full">
              <label>Description</label>
              <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Details..." rows={2} />
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)}>
                <option value="high">🔴 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>
            </div>
            <div className="form-group">
              <label>Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Est. Time (min)</label>
              <input type="number" value={estTime} onChange={e => setEstTime(e.target.value)} min="5" />
            </div>
            <div className="form-group full">
              <label>🔔 Reminder</label>
              <input type="datetime-local" value={reminderTime} onChange={e => setReminderTime(e.target.value)} />
            </div>
            <div className="form-group full">
              <label>Tags (comma-separated)</label>
              <input value={tags} onChange={e => setTags(e.target.value)} placeholder="homework, chapter-5" />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={addAssignment}>Add Assignment</button>
          </div>
        </div>
      )}

      {/* Assignments List */}
      <div className="assign-list">
        {filtered.length === 0 ? (
          <div className="empty-state card">
            <h3>No assignments found</h3>
            <p>Create your first assignment to get started</p>
          </div>
        ) : (
          filtered.map(a => {
            const overdue = a.dueDate && !a.completed && new Date(a.dueDate) < new Date();
            return (
              <div key={a.id} className={`assign-card card ${a.completed ? 'done' : ''} ${overdue ? 'overdue' : ''}`}>
                <div className="assign-top">
                  <button className={`check-btn ${a.completed ? 'checked' : ''}`} onClick={() => toggleComplete(a.id)}>
                    <HiOutlineCheckCircle />
                  </button>
                  <div className="assign-info">
                    <h4>{a.title}</h4>
                    {a.description && <p className="assign-desc">{a.description}</p>}
                    <div className="assign-meta">
                      <span className={`badge badge-${a.priority === 'high' ? 'danger' : a.priority === 'medium' ? 'warning' : 'success'}`}>{PRIORITIES[a.priority]?.label}</span>
                      <span className="tag">{a.category}</span>
                      {a.dueDate && <span className={`tag ${overdue ? 'tag-overdue' : ''}`}>📅 {new Date(a.dueDate).toLocaleDateString()}</span>}
                      {a.reminderTime && <span className="tag"><HiOutlineBell style={{ fontSize: 12 }} /> Reminder</span>}
                      {a.tags?.map(t => <span key={t} className="tag">#{t}</span>)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {a.completed && (
                      <button className="btn btn-icon btn-archive" onClick={() => archiveAssignment(a.id)} title="Archive">
                        <HiOutlineArchiveBox />
                      </button>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => setEditAssignment({ ...a })}>Edit</button>
                    <button className="btn btn-icon" onClick={() => deleteAssignment(a.id)}><HiOutlineTrash /></button>
                  </div>
                </div>
                <div className="assign-progress">
                  <input type="range" min="0" max="100" value={a.progress} onChange={e => updateProgress(a.id, e.target.value)} className="progress-slider" />
                  <span className="progress-label">{a.progress}%</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Archived Assignments */}
      {archivedAssignments.length > 0 && (
        <div className="archive-section">
          <button className="archive-toggle-btn" onClick={() => setShowArchived(!showArchived)}>
            <HiOutlineArchiveBox />
            {showArchived ? 'Hide' : 'Show'} Archived
            <span className="archive-count">{archivedAssignments.length}</span>
          </button>
          {showArchived && (
            <div className="archive-list assign-list">
              {archivedAssignments.map(a => (
                <div key={a.id} className="assign-card card done">
                  <div className="assign-top">
                    <div className="assign-info">
                      <h4>{a.title}</h4>
                      <div className="assign-meta">
                        <span className="tag">Archived</span>
                        {a.dueDate && <span className="tag">📅 {new Date(a.dueDate).toLocaleDateString()}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-icon" onClick={() => restoreAssignment(a.id)} title="Restore">
                        <HiOutlinePlus />
                      </button>
                      <button className="btn btn-icon" onClick={() => deleteArchivedAssignment(a.id)} title="Delete">
                        <HiOutlineTrash />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {recentlyDeleted.length > 0 && (
            <div className="card" style={{ marginTop: 16 }}>
              <h3>Recently Deleted</h3>
              {recentlyDeleted.map(a => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', padding: '10px 0' }}>
                  <strong>{a.title}</strong>
                  <button className="btn btn-secondary btn-sm" onClick={() => restoreDeletedAssignment(a.id)}>Restore</button>
                </div>
              ))}
            </div>
          )}

          {editAssignment && (
            <div className="modal-overlay" onClick={() => setEditAssignment(null)}>
              <div className="modal animate-scale-in" onClick={e => e.stopPropagation()}>
                <div className="modal-header"><h2>Edit Assignment</h2></div>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="form-group full"><label>Title</label><input value={editAssignment.title} onChange={e => setEditAssignment({ ...editAssignment, title: e.target.value })} /></div>
                    <div className="form-group full"><label>Description</label><textarea value={editAssignment.description || ''} onChange={e => setEditAssignment({ ...editAssignment, description: e.target.value })} /></div>
                    <div className="form-group"><label>Submission date</label><input type="date" value={editAssignment.dueDate || ''} onChange={e => setEditAssignment({ ...editAssignment, dueDate: e.target.value })} /></div>
                    <div className="form-group"><label>Priority</label><select value={editAssignment.priority} onChange={e => setEditAssignment({ ...editAssignment, priority: e.target.value })}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></div>
                    <div className="form-group"><label>Subject</label><input value={editAssignment.category || ''} onChange={e => setEditAssignment({ ...editAssignment, category: e.target.value })} /></div>
                    <div className="form-group"><label>Estimated time</label><input type="number" value={editAssignment.estimatedTime || 60} onChange={e => setEditAssignment({ ...editAssignment, estimatedTime: parseInt(e.target.value) })} /></div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button className="btn btn-secondary" onClick={() => setEditAssignment(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveAssignmentEdit}>Save Changes</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
