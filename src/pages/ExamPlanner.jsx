import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineAcademicCap, HiOutlineXMark } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId } from '../utils/helpers';
import './ExamPlanner.css';

export default function ExamPlanner({ toast }) {
  const [exams, setExams] = useLocalStorage('sp_exams', []);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');

  const addExam = () => {
    if (!name.trim() || !date) return;
    setExams([...exams, { id: generateId(), name: name.trim(), subject: subject.trim(), date, notes, createdAt: new Date().toISOString() }]);
    setName(''); setSubject(''); setDate(''); setNotes(''); setShowForm(false);
    toast?.success('Exam added!');
  };

  const deleteExam = (id) => {
    setExams(exams.filter(e => e.id !== id));
    toast?.info('Exam removed');
  };

  const sortedExams = [...exams].sort((a, b) => new Date(a.date) - new Date(b.date));
  const upcoming = sortedExams.filter(e => new Date(e.date) >= new Date());
  const past = sortedExams.filter(e => new Date(e.date) < new Date());

  const daysUntil = (dateStr) => {
    const diff = Math.ceil((new Date(dateStr) - new Date()) / 86400000);
    if (diff === 0) return 'Today!';
    if (diff === 1) return 'Tomorrow';
    if (diff < 0) return `${Math.abs(diff)} days ago`;
    return `${diff} days left`;
  };

  return (
    <div className="exam-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Planner</h1>
          <p className="page-subtitle">Prepare for your exams with countdown timers</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><HiOutlinePlus /> Add Exam</button>
      </div>

      {showForm && (
        <div className="card animate-scale-in" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16, fontWeight: 600 }}>New Exam</h3>
          <div className="form-grid">
            <div className="form-group">
              <label>Exam Name *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Final Mathematics" />
            </div>
            <div className="form-group">
              <label>Subject</label>
              <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Mathematics" />
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Study tips, chapters..." />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={addExam}>Add Exam</button>
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <>
          <h2 className="section-heading">📅 Upcoming Exams</h2>
          <div className="exam-grid">
            {upcoming.map(e => {
              const days = Math.ceil((new Date(e.date) - new Date()) / 86400000);
              const urgent = days <= 3;
              return (
                <div key={e.id} className={`exam-card card ${urgent ? 'urgent' : ''}`}>
                  <div className="exam-countdown">
                    <span className="countdown-num">{Math.max(0, days)}</span>
                    <span className="countdown-label">days left</span>
                  </div>
                  <div className="exam-info">
                    <h4>{e.name}</h4>
                    {e.subject && <span className="badge badge-accent">{e.subject}</span>}
                    <p className="exam-date">{new Date(e.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                    {e.notes && <p className="exam-notes">{e.notes}</p>}
                  </div>
                  <button className="btn btn-icon" onClick={() => deleteExam(e.id)}><HiOutlineTrash /></button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {past.length > 0 && (
        <>
          <h2 className="section-heading" style={{ marginTop: 32 }}>✅ Past Exams</h2>
          <div className="exam-grid past">
            {past.map(e => (
              <div key={e.id} className="exam-card card past-card">
                <div className="exam-info">
                  <h4>{e.name}</h4>
                  {e.subject && <span className="badge badge-accent">{e.subject}</span>}
                  <p className="exam-date">{daysUntil(e.date)}</p>
                </div>
                <button className="btn btn-icon" onClick={() => deleteExam(e.id)}><HiOutlineTrash /></button>
              </div>
            ))}
          </div>
        </>
      )}

      {exams.length === 0 && (
        <div className="empty-state card">
          <HiOutlineAcademicCap style={{ fontSize: 48 }} />
          <h3>No exams planned</h3>
          <p>Add your upcoming exams to start preparing</p>
        </div>
      )}
    </div>
  );
}
