import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineTrash, HiOutlineMagnifyingGlass, HiOutlineMapPin, HiOutlineXMark } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, SUBJECT_COLORS } from '../utils/helpers';
import './Notes.css';

export default function Notes({ toast }) {
  const [notes, setNotes] = useLocalStorage('sp_notes', []);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [editId, setEditId] = useState(null);

  const addNote = () => {
    if (!title.trim() && !content.trim()) return;
    if (editId) {
      setNotes(notes.map(n => n.id === editId ? { ...n, title: title.trim(), content, color, updatedAt: new Date().toISOString() } : n));
      toast?.success('Note updated!');
    } else {
      setNotes([{ id: generateId(), title: title.trim(), content, color, pinned: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...notes]);
      toast?.success('Note created!');
    }
    setTitle(''); setContent(''); setEditId(null); setShowForm(false);
  };

  const editNote = (note) => {
    setTitle(note.title); setContent(note.content); setColor(note.color);
    setEditId(note.id); setShowForm(true);
  };

  const deleteNote = (id) => {
    setNotes(notes.filter(n => n.id !== id));
    toast?.info('Note deleted');
  };

  const togglePin = (id) => {
    setNotes(notes.map(n => n.id === id ? { ...n, pinned: !n.pinned } : n));
  };

  let filtered = [...notes];
  if (search) filtered = filtered.filter(n => n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase()));
  const pinned = filtered.filter(n => n.pinned);
  const unpinned = filtered.filter(n => !n.pinned);

  return (
    <div className="notes-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notes</h1>
          <p className="page-subtitle">Capture your thoughts and ideas</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditId(null); setTitle(''); setContent(''); }}><HiOutlinePlus /> New Note</button>
      </div>

      {/* Search */}
      <div className="topbar-search" style={{ maxWidth: 400, marginBottom: 20 }}>
        <HiOutlineMagnifyingGlass className="topbar-search-icon" />
        <input placeholder="Search notes..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Form */}
      {showForm && (
        <div className="card note-form animate-scale-in" style={{ borderTop: `3px solid ${color}` }}>
          <input className="note-title-input" placeholder="Note title" value={title} onChange={e => setTitle(e.target.value)} />
          <textarea className="note-content-input" placeholder="Write your note here..." value={content} onChange={e => setContent(e.target.value)} rows={5} />
          <div className="note-form-footer">
            <div className="color-palette">
              {SUBJECT_COLORS.slice(0, 8).map(c => (
                <button key={c} className={`color-dot ${color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setColor(c)} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary" onClick={() => { setShowForm(false); setEditId(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={addNote}>{editId ? 'Update' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Pinned */}
      {pinned.length > 0 && (
        <>
          <h3 className="section-heading">📌 Pinned</h3>
          <div className="notes-grid">
            {pinned.map(n => (
              <NoteCard key={n.id} note={n} onEdit={editNote} onDelete={deleteNote} onTogglePin={togglePin} />
            ))}
          </div>
        </>
      )}

      {/* All */}
      {unpinned.length > 0 && (
        <>
          {pinned.length > 0 && <h3 className="section-heading">Others</h3>}
          <div className="notes-grid">
            {unpinned.map(n => (
              <NoteCard key={n.id} note={n} onEdit={editNote} onDelete={deleteNote} onTogglePin={togglePin} />
            ))}
          </div>
        </>
      )}

      {filtered.length === 0 && (
        <div className="empty-state card">
          <h3>No notes yet</h3>
          <p>Create a note to get started</p>
        </div>
      )}
    </div>
  );
}

function NoteCard({ note, onEdit, onDelete, onTogglePin }) {
  return (
    <div className="note-card card" style={{ borderTop: `3px solid ${note.color}` }} onClick={() => onEdit(note)}>
      <div className="note-card-header">
        <h4>{note.title || 'Untitled'}</h4>
        <div className="note-card-actions">
          <button className={`btn btn-icon btn-sm ${note.pinned ? 'active' : ''}`} onClick={e => { e.stopPropagation(); onTogglePin(note.id); }} title="Pin">
            <HiOutlineMapPin />
          </button>
          <button className="btn btn-icon btn-sm" onClick={e => { e.stopPropagation(); onDelete(note.id); }} title="Delete">
            <HiOutlineTrash />
          </button>
        </div>
      </div>
      <p className="note-card-text">{note.content || 'No content'}</p>
      <span className="note-card-date">{new Date(note.updatedAt).toLocaleDateString()}</span>
    </div>
  );
}
