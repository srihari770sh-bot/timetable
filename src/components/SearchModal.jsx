import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineMagnifyingGlass, HiOutlineCalendarDays, HiOutlineDocumentText,
  HiOutlineClipboardDocumentList, HiOutlineFlag, HiOutlineSparkles,
  HiOutlineXMark
} from 'react-icons/hi2';
import './SearchModal.css';

const SEARCH_SOURCES = [
  { key: 'sp_tasks', label: 'Tasks', icon: HiOutlineCalendarDays, path: '/daily-planner', titleKey: 'title', metaKey: 'date' },
  { key: 'sp_notes', label: 'Notes', icon: HiOutlineDocumentText, path: '/notes', titleKey: 'title', metaKey: 'updatedAt', metaFormat: 'date' },
  { key: 'sp_assignments', label: 'Assignments', icon: HiOutlineClipboardDocumentList, path: '/assignments', titleKey: 'title', metaKey: 'dueDate' },
  { key: 'sp_goals', label: 'Goals', icon: HiOutlineFlag, path: '/goals', titleKey: 'title', metaKey: 'period' },
  { key: 'sp_habits_list', label: 'Habits', icon: HiOutlineSparkles, path: '/habits', titleKey: 'name', metaKey: 'unit' },
  { key: 'sp_documents', label: 'Documents', icon: HiOutlineDocumentText, path: '/documents', titleKey: 'name', metaKey: 'category' },
];

export default function SearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const getResults = useCallback(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const results = [];

    for (const source of SEARCH_SOURCES) {
      try {
        const raw = localStorage.getItem(source.key);
        if (!raw) continue;
        const items = JSON.parse(raw);
        if (!Array.isArray(items)) continue;

        const matches = items.filter(item => {
          const title = (item[source.titleKey] || '').toLowerCase();
          const content = (item.content || item.description || '').toLowerCase();
          return title.includes(q) || content.includes(q);
        }).slice(0, 5);

        if (matches.length > 0) {
          results.push({
            ...source,
            items: matches.map(item => ({
              id: item.id,
              title: item[source.titleKey] || 'Untitled',
              meta: source.metaFormat === 'date' && item[source.metaKey]
                ? new Date(item[source.metaKey]).toLocaleDateString()
                : item[source.metaKey] || '',
              path: source.path,
            })),
          });
        }
      } catch { /* skip corrupt data */ }
    }
    return results;
  }, [query]);

  const results = getResults();
  const flatResults = results.flatMap(r => r.items);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => Math.min(i + 1, flatResults.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => Math.max(i - 1, 0));
    }
    if (e.key === 'Enter' && flatResults[activeIdx]) {
      navigate(flatResults[activeIdx].path);
      onClose();
    }
  };

  const handleItemClick = (item) => {
    navigate(item.path);
    onClose();
  };

  if (!isOpen) return null;

  let globalIdx = -1;

  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-modal" onClick={e => e.stopPropagation()}>
        <div className="search-modal-input-wrap">
          <HiOutlineMagnifyingGlass />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search tasks, notes, assignments, goals..."
            value={query}
            onChange={e => { setQuery(e.target.value); setActiveIdx(0); }}
            onKeyDown={handleKeyDown}
          />
          <span className="search-modal-kbd" onClick={onClose}>ESC</span>
        </div>

        <div className="search-results">
          {query.trim() && flatResults.length === 0 && (
            <div className="search-empty">
              <HiOutlineMagnifyingGlass />
              <p>No results found for "{query}"</p>
            </div>
          )}
          {results.map(group => (
            <div key={group.key}>
              <div className="search-category-label">{group.label}</div>
              {group.items.map(item => {
                globalIdx++;
                const idx = globalIdx;
                const Icon = group.icon;
                return (
                  <div
                    key={item.id}
                    className={`search-result-item ${activeIdx === idx ? 'active' : ''}`}
                    onClick={() => handleItemClick(item)}
                    onMouseEnter={() => setActiveIdx(idx)}
                  >
                    <Icon />
                    <div className="search-result-text">
                      <div className="search-result-title">{item.title}</div>
                      {item.meta && <div className="search-result-meta">{item.meta}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {!query.trim() && (
          <div className="search-empty">
            <HiOutlineMagnifyingGlass />
            <p>Start typing to search across all your data</p>
          </div>
        )}

        <div className="search-footer">
          <span><kbd>↑↓</kbd> Navigate</span>
          <span><kbd>↵</kbd> Open</span>
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </div>
    </div>
  );
}
