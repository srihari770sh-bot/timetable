import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineXMark } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, logActivity } from '../utils/helpers';
import './Habits.css';

const DEFAULT_HABITS = [
  { name: 'Water Intake', icon: '💧', unit: '8 glasses' },
  { name: 'Exercise', icon: '🏃', unit: '30 min' },
  { name: 'Reading', icon: '📚', unit: '20 pages' },
  { name: 'Coding', icon: '💻', unit: '1 hour' },
  { name: 'Revision', icon: '📝', unit: '1 session' },
  { name: 'Meditation', icon: '🧘', unit: '10 min' },
  { name: 'Sleep', icon: '😴', unit: '8 hours' },
];

export default function HabitTracker({ toast }) {
  const defaultHabits = DEFAULT_HABITS.map((h, i) => ({ ...h, id: 'default_' + i, custom: false }));
  const [habits, setHabits] = useLocalStorage('sp_habits_list', defaultHabits);
  const [log, setLog] = useLocalStorage('sp_habit_log', {});
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('⭐');
  const [newUnit, setNewUnit] = useState('');
  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date(); return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  });
  const [editHabit, setEditHabit] = useState(null);

  const today = new Date().toISOString().split('T')[0];

  const toggleHabit = (habitId) => {
    const key = `${today}-${habitId}`;
    const next = !log[key];
    setLog({ ...log, [key]: next });
    const habit = habits.find(h => h.id === habitId);
    logActivity(next ? 'Habit Completed' : 'Habit Missed', habit?.name || 'Habit', {
      relatedId: habitId,
      relatedName: habit?.name,
      updatedValue: next ? 'Completed' : 'Missed'
    });
  };

  const addHabit = () => {
    if (!newName.trim()) return;
    const habit = { id: generateId(), name: newName.trim(), icon: newIcon, unit: newUnit, custom: true };
    setHabits([...habits, habit]);
    logActivity('Habit Completed', habit.name, { relatedId: habit.id, relatedName: habit.name, updatedValue: 'Created' });
    setNewName(''); setNewIcon('⭐'); setNewUnit(''); setShowAdd(false);
    toast?.success('Habit added!');
  };

  const deleteHabit = (id) => {
    const habit = habits.find(h => h.id === id);
    if (!habit || !window.confirm(`Delete "${habit.name}"?`)) return;
    setHabits(habits.filter(h => h.id !== id));
    logActivity('Habit Missed', habit.name, { relatedId: habit.id, relatedName: habit.name, updatedValue: 'Deleted' });
    toast?.info('Habit removed');
  };

  // Calculate streaks
  const getStreak = (habitId) => {
    let streak = 0;
    let d = new Date();
    while (true) {
      const ds = d.toISOString().split('T')[0];
      if (log[`${ds}-${habitId}`]) { streak++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return streak;
  };

  // Heatmap data for selected month
  const [heatYear, heatMonth] = viewMonth.split('-').map(Number);
  const daysInMonth = new Date(heatYear, heatMonth, 0).getDate();
  const heatDays = Array.from({ length: daysInMonth }, (_, i) => {
    const ds = `${heatYear}-${heatMonth.toString().padStart(2, '0')}-${(i + 1).toString().padStart(2, '0')}`;
    const count = habits.filter(h => log[`${ds}-${h.id}`]).length;
    return { day: i + 1, count, date: ds };
  });

  const saveHabitEdit = () => {
    if (!editHabit?.name?.trim()) return;
    setHabits(habits.map(h => h.id === editHabit.id ? { ...h, name: editHabit.name.trim(), icon: editHabit.icon, unit: editHabit.unit } : h));
    logActivity('Habit Completed', editHabit.name, { relatedId: editHabit.id, relatedName: editHabit.name, updatedValue: 'Edited' });
    setEditHabit(null);
    toast?.success('Habit updated');
  };

  return (
    <div className="habits-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Habit Tracker</h1>
          <p className="page-subtitle">Build consistency, one day at a time</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}><HiOutlinePlus /> Add Habit</button>
      </div>

      {/* Add Form */}
      {showAdd && (
        <div className="card habit-form animate-scale-in">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input placeholder="Emoji" value={newIcon} onChange={e => setNewIcon(e.target.value)} style={{ width: 60, textAlign: 'center' }} />
            <input placeholder="Habit name" value={newName} onChange={e => setNewName(e.target.value)} style={{ flex: 1 }} />
            <input placeholder="Goal (e.g. 30 min)" value={newUnit} onChange={e => setNewUnit(e.target.value)} style={{ width: 140 }} />
            <button className="btn btn-primary" onClick={addHabit}>Add</button>
          </div>
        </div>
      )}

      {/* Today's Habits */}
      <h2 className="section-heading">Today — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h2>
      <div className="habits-grid">
        {habits.map(h => {
          const done = !!log[`${today}-${h.id}`];
          const streak = getStreak(h.id);
          return (
            <div key={h.id} className={`habit-card card ${done ? 'done' : ''}`} onClick={() => toggleHabit(h.id)}>
              <div className="habit-icon">{h.icon}</div>
              <div className="habit-info">
                <h4>{h.name}</h4>
                {h.unit && <span className="habit-unit">{h.unit}</span>}
              </div>
              {streak > 0 && <div className="habit-streak">🔥 {streak}</div>}
              {h.custom && (
                <>
                  <button className="btn btn-icon habit-del" title="Edit" onClick={(e) => { e.stopPropagation(); setEditHabit({ ...h }); }}>✎</button>
                  <button className="btn btn-icon habit-del" onClick={(e) => { e.stopPropagation(); deleteHabit(h.id); }}>
                    <HiOutlineTrash />
                  </button>
                </>
              )}
              <div className={`habit-check ${done ? 'checked' : ''}`}>✓</div>
            </div>
          );
        })}
      </div>

      {/* Monthly Heatmap */}
      <div className="card" style={{ marginTop: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3>Monthly Heatmap</h3>
          <input type="month" value={viewMonth} onChange={e => setViewMonth(e.target.value)} style={{ width: 'auto' }} />
        </div>
        <div className="heatmap-grid">
          {heatDays.map(d => {
            const intensity = habits.length ? d.count / habits.length : 0;
            return (
              <div
                key={d.day}
                className="heatmap-cell"
                style={{ opacity: 0.2 + intensity * 0.8, background: intensity > 0 ? 'var(--accent)' : 'var(--bg-tertiary)' }}
                title={`${d.date}: ${d.count}/${habits.length} habits`}
              >
                {d.day}
              </div>
            );
          })}
        </div>
      </div>

      {editHabit && (
        <div className="modal-overlay" onClick={() => setEditHabit(null)}>
          <div className="modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Habit</h2></div>
            <div className="modal-body" style={{ display: 'flex', gap: 10 }}>
              <input value={editHabit.icon} onChange={e => setEditHabit({ ...editHabit, icon: e.target.value })} style={{ width: 60 }} />
              <input value={editHabit.name} onChange={e => setEditHabit({ ...editHabit, name: e.target.value })} style={{ flex: 1 }} />
              <input value={editHabit.unit || ''} onChange={e => setEditHabit({ ...editHabit, unit: e.target.value })} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditHabit(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveHabitEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
