import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlinePencil, HiOutlineDocumentDuplicate, HiOutlineXMark } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, DAYS_OF_WEEK, SUBJECT_COLORS } from '../utils/helpers';
import './WeeklyTimetable.css';
import { exportObjectListPdf } from '../utils/pdf';
import { HiOutlineArrowDownTray } from 'react-icons/hi2';

const defaultSlots = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

export default function WeeklyTimetable({ toast }) {
  const [timetable, setTimetable] = useLocalStorage('sp_timetable', {});
  const [showModal, setShowModal] = useState(false);
  const [editCell, setEditCell] = useState(null);
  const [subject, setSubject] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [blockType, setBlockType] = useState('subject');

  const openAdd = (day, time) => {
    setEditCell({ day, time });
    const existing = timetable[`${day}-${time}`];
    if (existing) {
      setSubject(existing.subject);
      setColor(existing.color);
      setBlockType(existing.type || 'subject');
    } else {
      setSubject('');
      setColor(SUBJECT_COLORS[Math.floor(Math.random() * SUBJECT_COLORS.length)]);
      setBlockType('subject');
    }
    setShowModal(true);
  };

  const saveBlock = () => {
    if (!subject.trim() && blockType === 'subject') return;
    const key = `${editCell.day}-${editCell.time}`;
    setTimetable({ ...timetable, [key]: { subject: subject.trim() || blockType, color, type: blockType } });
    setShowModal(false);
    toast?.success('Block saved!');
  };

  const deleteBlock = () => {
    const key = `${editCell.day}-${editCell.time}`;
    const updated = { ...timetable };
    delete updated[key];
    setTimetable(updated);
    setShowModal(false);
    toast?.success('Block removed');
  };

  const clearAll = () => {
    if (window.confirm('Clear entire timetable?')) {
      setTimetable({});
      toast?.info('Timetable cleared');
    }
  };

  const duplicateDay = (fromDay) => {
    const dayBlocks = {};
    DAYS_OF_WEEK.forEach(toDay => {
      if (toDay === fromDay) return;
      defaultSlots.forEach(time => {
        const fromKey = `${fromDay}-${time}`;
        if (timetable[fromKey]) {
          dayBlocks[`${toDay}-${time}`] = { ...timetable[fromKey] };
        }
      });
    });
    // Only prompted — duplicate to next day
    const idx = DAYS_OF_WEEK.indexOf(fromDay);
    const toDay = DAYS_OF_WEEK[(idx + 1) % 7];
    const copied = {};
    defaultSlots.forEach(time => {
      const fromKey = `${fromDay}-${time}`;
      if (timetable[fromKey]) {
        copied[`${toDay}-${time}`] = { ...timetable[fromKey] };
      }
    });
    setTimetable({ ...timetable, ...copied });
    toast?.success(`Copied ${fromDay} → ${toDay}`);
  };

  return (
    <div className="timetable-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Weekly Timetable</h1>
          <p className="page-subtitle">Organize your class schedule for the week</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={clearAll}><HiOutlineTrash /> Clear</button>
          <button className="btn btn-secondary" onClick={() => exportObjectListPdf('Weekly Timetable', Object.entries(timetable).map(([key, value]) => `${key}: ${value.subject || value.type || 'Block'}`), 'weekly-timetable.pdf')}><HiOutlineArrowDownTray /> Export PDF</button>
        </div>
      </div>

      {/* Timetable Grid */}
      <div className="timetable-scroll">
        <table className="timetable-grid">
          <thead>
            <tr>
              <th className="time-col">Time</th>
              {DAYS_OF_WEEK.map(day => (
                <th key={day}>
                  <span>{day.slice(0, 3)}</span>
                  <button className="dup-btn" onClick={() => duplicateDay(day)} title={`Copy ${day} to next day`}>
                    <HiOutlineDocumentDuplicate />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {defaultSlots.map(time => (
              <tr key={time}>
                <td className="time-cell">{time}</td>
                {DAYS_OF_WEEK.map(day => {
                  const block = timetable[`${day}-${time}`];
                  return (
                    <td key={day} className="tt-cell" onClick={() => openAdd(day, time)}>
                      {block ? (
                        <div className="tt-block" style={{ background: block.color + '22', borderLeft: `3px solid ${block.color}`, color: block.color }}>
                          {block.type === 'break' ? '☕ Break' : block.type === 'lunch' ? '🍽️ Lunch' : block.subject}
                        </div>
                      ) : (
                        <div className="tt-empty">
                          <HiOutlinePlus />
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{timetable[`${editCell.day}-${editCell.time}`] ? 'Edit Block' : 'Add Block'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}><HiOutlineXMark /></button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>Type</label>
                <select value={blockType} onChange={e => setBlockType(e.target.value)}>
                  <option value="subject">Subject</option>
                  <option value="break">Break</option>
                  <option value="lunch">Lunch</option>
                </select>
              </div>
              {blockType === 'subject' && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>Subject Name</label>
                  <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Mathematics" autoFocus />
                </div>
              )}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>Color</label>
                <div className="color-palette">
                  {SUBJECT_COLORS.map(c => (
                    <button key={c} className={`color-dot ${color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setColor(c)} />
                  ))}
                </div>
              </div>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-tertiary)' }}>
                {editCell.day} at {editCell.time}
              </p>
            </div>
            <div className="modal-footer">
              {timetable[`${editCell.day}-${editCell.time}`] && (
                <button className="btn btn-danger btn-sm" onClick={deleteBlock}><HiOutlineTrash /> Delete</button>
              )}
              <button className="btn btn-primary" onClick={saveBlock}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
