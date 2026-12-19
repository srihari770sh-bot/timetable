import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineCheckCircle, HiOutlineTrophy, HiOutlineArchiveBox } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, logActivity, moveToRecentlyDeleted } from '../utils/helpers';
import './Goals.css';

const PERIODS = ['daily', 'weekly', 'monthly', 'yearly'];
const PERIOD_LABELS = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };

export default function GoalTracker({ toast }) {
  const [goals, setGoals] = useLocalStorage('sp_goals', []);
  const [archivedGoals, setArchivedGoals] = useLocalStorage('sp_archived_goals', []);
  const [showForm, setShowForm] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [activePeriod, setActivePeriod] = useState('daily');
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState('daily');
  const [milestones, setMilestones] = useState('');
  const [editGoal, setEditGoal] = useState(null);
  const [recentlyDeleted, setRecentlyDeleted] = useLocalStorage('sp_recently_deleted_goals', []);

  const addGoal = () => {
    if (!title.trim()) return;
    const g = {
      id: generateId(), title: title.trim(), period, completed: false,
      milestones: milestones.split('\n').filter(Boolean).map((m, i) => ({ id: i, text: m.trim(), done: false })),
      createdAt: new Date().toISOString()
    };
    setGoals([...goals, g]);
    logActivity('Goal Created', g.title, { relatedId: g.id, relatedName: g.title, updatedValue: g.period });
    setTitle(''); setMilestones(''); setShowForm(false);
    toast?.success('Goal added!');
  };

  const toggleGoal = (id) => {
    const goal = goals.find(g => g.id === id);
    const newCompleted = !goal.completed;
    setGoals(goals.map(g => g.id === id ? { ...g, completed: newCompleted } : g));
    if (newCompleted) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      toast?.success('🎉 Goal completed!');
    }
  };

  const toggleMilestone = (goalId, msId) => {
    setGoals(goals.map(g => {
      if (g.id !== goalId) return g;
      const ms = g.milestones.map(m => m.id === msId ? { ...m, done: !m.done } : m);
      return { ...g, milestones: ms };
    }));
  };

  const deleteGoal = (id) => {
    const goal = goals.find(g => g.id === id);
    if (!goal || !window.confirm(`Move "${goal.title}" to Recently Deleted?`)) return;
    moveToRecentlyDeleted('sp_recently_deleted_goals', goal);
    setRecentlyDeleted(JSON.parse(localStorage.getItem('sp_recently_deleted_goals') || '[]'));
    setGoals(goals.filter(g => g.id !== id));
    logActivity('Goal Deleted', goal.title, { relatedId: goal.id, relatedName: goal.title });
    toast?.info('Goal removed');
  };

  const archiveGoal = (id) => {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    setArchivedGoals([...archivedGoals, { ...goal, archivedAt: new Date().toISOString() }]);
    setGoals(goals.filter(g => g.id !== id));
    toast?.info('Goal archived');
  };

  const restoreGoal = (id) => {
    const goal = archivedGoals.find(g => g.id === id);
    if (!goal) return;
    const { archivedAt, ...restored } = goal;
    setGoals([...goals, restored]);
    setArchivedGoals(archivedGoals.filter(g => g.id !== id));
    toast?.success('Goal restored');
  };

  const deleteArchivedGoal = (id) => {
    if (!window.confirm('Permanently delete this archived goal?')) return;
    setArchivedGoals(archivedGoals.filter(g => g.id !== id));
    toast?.info('Archived goal deleted');
  };

  const saveGoalEdit = () => {
    if (!editGoal?.title?.trim()) return;
    setGoals(goals.map(g => g.id === editGoal.id ? {
      ...g,
      title: editGoal.title.trim(),
      period: editGoal.period,
      milestones: (editGoal.milestonesText || '').split('\n').filter(Boolean).map((text, i) => ({
        id: i,
        text: text.trim(),
        done: g.milestones?.find(m => m.text === text.trim())?.done || false
      }))
    } : g));
    logActivity('Goal Updated', editGoal.title, { relatedId: editGoal.id, relatedName: editGoal.title, updatedValue: editGoal.period });
    setEditGoal(null);
    toast?.success('Goal updated');
  };

  const restoreDeletedGoal = (id) => {
    const goal = recentlyDeleted.find(g => g.id === id);
    if (!goal) return;
    const { deletedAt, ...restored } = goal;
    setGoals([...goals, restored]);
    setRecentlyDeleted(recentlyDeleted.filter(g => g.id !== id));
    logActivity('Goal Updated', restored.title, { relatedId: restored.id, relatedName: restored.title, updatedValue: 'Restored' });
    toast?.success('Goal restored');
  };

  const filtered = goals.filter(g => g.period === activePeriod);
  const completedCount = filtered.filter(g => g.completed).length;
  const pct = filtered.length ? Math.round((completedCount / filtered.length) * 100) : 0;
  const periodArchived = archivedGoals.filter(g => g.period === activePeriod);

  return (
    <div className="goals-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Goal Tracker</h1>
          <p className="page-subtitle">Set goals, track milestones, celebrate wins</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><HiOutlinePlus /> New Goal</button>
      </div>

      {/* Period Tabs */}
      <div className="period-tabs">
        {PERIODS.map(p => (
          <button key={p} className={`tab-btn ${activePeriod === p ? 'active' : ''}`} onClick={() => setActivePeriod(p)}>
            {PERIOD_LABELS[p]}
            <span className="tab-count">{goals.filter(g => g.period === p).length}</span>
          </button>
        ))}
      </div>

      {/* Progress */}
      <div className="goal-progress-wrap">
        <div className="goal-pct-circle">
          <svg viewBox="0 0 36 36">
            <path className="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
            <path className="circle-fg" strokeDasharray={`${pct}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          </svg>
          <div className="circle-text">{pct}%</div>
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>{completedCount} of {filtered.length} goals completed</div>
          <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)' }}>{PERIOD_LABELS[activePeriod]} progress</div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="card goal-form animate-scale-in">
          <div className="form-row">
            <input placeholder="What's your goal?" value={title} onChange={e => setTitle(e.target.value)} autoFocus />
          </div>
          <div className="form-row">
            <select value={period} onChange={e => setPeriod(e.target.value)} style={{ width: 'auto' }}>
              {PERIODS.map(p => <option key={p} value={p}>{PERIOD_LABELS[p]}</option>)}
            </select>
          </div>
          <div className="form-row">
            <textarea placeholder="Milestones (one per line)" value={milestones} onChange={e => setMilestones(e.target.value)} rows={3} />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={addGoal}>Add Goal</button>
          </div>
        </div>
      )}

      {/* Goals List */}
      <div className="goals-list">
        {filtered.length === 0 ? (
          <div className="empty-state card">
            <HiOutlineTrophy style={{ fontSize: 48 }} />
            <h3>No {PERIOD_LABELS[activePeriod].toLowerCase()} goals yet</h3>
            <p>Set a goal and start tracking your progress</p>
          </div>
        ) : (
          filtered.map(g => {
            const msDone = g.milestones?.filter(m => m.done).length || 0;
            const msTotal = g.milestones?.length || 0;
            return (
              <div key={g.id} className={`goal-card card ${g.completed ? 'done' : ''}`}>
                <div className="goal-top">
                  <button className={`check-btn ${g.completed ? 'checked' : ''}`} onClick={() => toggleGoal(g.id)}>
                    <HiOutlineCheckCircle />
                  </button>
                  <div className="goal-info">
                    <h4>{g.title}</h4>
                    {msTotal > 0 && <span className="ms-count">{msDone}/{msTotal} milestones</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {g.completed && (
                      <button className="btn btn-icon btn-archive" onClick={() => archiveGoal(g.id)} title="Archive">
                        <HiOutlineArchiveBox />
                      </button>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => setEditGoal({ ...g, milestonesText: g.milestones?.map(m => m.text).join('\n') || '' })}>Edit</button>
                    <button className="btn btn-icon" onClick={() => deleteGoal(g.id)}><HiOutlineTrash /></button>
                  </div>
                </div>
                {g.milestones?.length > 0 && (
                  <div className="milestone-list">
                    {g.milestones.map(m => (
                      <label key={m.id} className={`milestone ${m.done ? 'done' : ''}`}>
                        <input type="checkbox" checked={m.done} onChange={() => toggleMilestone(g.id, m.id)} />
                        <span>{m.text}</span>
                      </label>
                    ))}
                  </div>
                )}
                {msTotal > 0 && (
                  <div className="progress-bar" style={{ marginTop: 10 }}>
                    <div className="progress-bar-fill" style={{ width: `${(msDone / msTotal) * 100}%` }} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Archived Goals */}
      {periodArchived.length > 0 && (
        <div className="archive-section">
          <button className="archive-toggle-btn" onClick={() => setShowArchived(!showArchived)}>
            <HiOutlineArchiveBox />
            {showArchived ? 'Hide' : 'Show'} Archived
            <span className="archive-count">{periodArchived.length}</span>
          </button>
          {showArchived && (
            <div className="archive-list goals-list">
              {periodArchived.map(g => (
                <div key={g.id} className="goal-card card done">
                  <div className="goal-top">
                    <div className="goal-info">
                      <h4>{g.title}</h4>
                      <span className="tag">Archived</span>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-icon" onClick={() => restoreGoal(g.id)} title="Restore">
                        <HiOutlinePlus />
                      </button>
                      <button className="btn btn-icon" onClick={() => deleteArchivedGoal(g.id)} title="Delete">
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
              {recentlyDeleted.map(goal => (
                <div key={goal.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', padding: '10px 0' }}>
                  <strong>{goal.title}</strong>
                  <button className="btn btn-secondary btn-sm" onClick={() => restoreDeletedGoal(goal.id)}>Restore</button>
                </div>
              ))}
            </div>
          )}

          {editGoal && (
            <div className="modal-overlay" onClick={() => setEditGoal(null)}>
              <div className="modal animate-scale-in" onClick={e => e.stopPropagation()}>
                <div className="modal-header"><h2>Edit Goal</h2></div>
                <div className="modal-body">
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label>Goal name</label>
                    <input value={editGoal.title} onChange={e => setEditGoal({ ...editGoal, title: e.target.value })} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label>Period</label>
                    <select value={editGoal.period} onChange={e => setEditGoal({ ...editGoal, period: e.target.value })}>
                      {PERIODS.map(p => <option key={p} value={p}>{PERIOD_LABELS[p]}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Milestones</label>
                    <textarea rows={4} value={editGoal.milestonesText} onChange={e => setEditGoal({ ...editGoal, milestonesText: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button className="btn btn-secondary" onClick={() => setEditGoal(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveGoalEdit}>Save Changes</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
