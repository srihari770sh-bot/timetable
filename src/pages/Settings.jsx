import React, { useRef } from 'react';
import { HiOutlineSun, HiOutlineMoon, HiOutlineArrowDownTray, HiOutlineArrowUpTray, HiOutlineTrash } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { exportAllData, importData, SUBJECT_COLORS } from '../utils/helpers';
import './Settings.css';

const ACCENTS = [
  { name: 'Indigo', key: 'indigo', color: '#6366f1' },
  { name: 'Violet', key: 'violet', color: '#8b5cf6' },
  { name: 'Rose', key: 'rose', color: '#f43f5e' },
  { name: 'Emerald', key: 'emerald', color: '#10b981' },
  { name: 'Amber', key: 'amber', color: '#f59e0b' },
  { name: 'Cyan', key: 'cyan', color: '#06b6d4' },
  { name: 'Pink', key: 'pink', color: '#ec4899' },
];

const FONTS = ['Inter', 'Roboto, sans-serif', 'Outfit, sans-serif', 'system-ui', 'Georgia, serif'];

export default function Settings({ toast, theme, setTheme, accent, setAccent, notif }) {
  const [userName, setUserName] = useLocalStorage('sp_user_name', 'Student');
  const [fontSize, setFontSize] = useLocalStorage('sp_font_size', '16');
  const [fontFamily, setFontFamily] = useLocalStorage('sp_font_family', 'Inter');
  const fileRef = useRef(null);
  const [storageEstimate, setStorageEstimate] = React.useState(null);

  React.useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage.estimate().then(setStorageEstimate).catch(() => setStorageEstimate(null));
    }
  }, []);

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const count = await importData(file);
      toast?.success(`Imported ${count} items. Refreshing...`);
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      toast?.error(err.message);
    }
  };

  const clearData = () => {
    if (window.confirm('Delete ALL data? This cannot be undone.')) {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith('sp_')) keys.push(k);
      }
      keys.forEach(k => localStorage.removeItem(k));
      if (indexedDB && window.confirm('Also delete locally stored document files?')) {
        indexedDB.deleteDatabase('studyflow_documents');
      }
      toast?.success('All data cleared. Refreshing...');
      setTimeout(() => window.location.reload(), 1500);
    }
  };

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Customize your experience</p>
      </div>

      {/* Profile */}
      <div className="card settings-section">
        <h3>Profile</h3>
        <div className="settings-row">
          <label>Your Name</label>
          <input value={userName} onChange={e => setUserName(e.target.value)} placeholder="Enter your name" style={{ maxWidth: 300 }} />
        </div>
      </div>

      {/* Appearance */}
      <div className="card settings-section">
        <h3>Appearance</h3>
        <div className="settings-row">
          <label>Theme</label>
          <div className="theme-toggle">
            <button className={`theme-btn ${theme === 'light' ? 'active' : ''}`} onClick={() => setTheme('light')}>
              <HiOutlineSun /> Light
            </button>
            <button className={`theme-btn ${theme === 'dark' ? 'active' : ''}`} onClick={() => setTheme('dark')}>
              <HiOutlineMoon /> Dark
            </button>
          </div>
        </div>

        <div className="settings-row">
          <label>Accent Color</label>
          <div className="accent-options">
            {ACCENTS.map(a => (
              <button
                key={a.key}
                className={`accent-dot ${accent === a.key ? 'active' : ''}`}
                style={{ background: a.color }}
                onClick={() => setAccent(a.key)}
                title={a.name}
              />
            ))}
          </div>
        </div>

        <div className="settings-row">
          <label>Font Size</label>
          <div className="font-size-control">
            <input type="range" min="12" max="20" value={fontSize} onChange={e => { setFontSize(e.target.value); document.documentElement.style.fontSize = e.target.value + 'px'; }} />
            <span>{fontSize}px</span>
          </div>
        </div>

        <div className="settings-row">
          <label>Font Family</label>
          <select value={fontFamily} onChange={e => { setFontFamily(e.target.value); document.documentElement.style.setProperty('--font-sans', e.target.value); }} style={{ maxWidth: 220 }}>
            {FONTS.map(f => <option key={f} value={f}>{f.split(',')[0]}</option>)}
          </select>
        </div>
      </div>

      {/* Notifications */}
      {notif && (
        <div className="card settings-section">
          <h3>Notifications</h3>
          <div className="settings-row" style={{ alignItems: 'center' }}>
            <label>Browser Notifications</label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <span className={`badge badge-${notif.permission === 'granted' ? 'success' : 'warning'}`}>
                {notif.permission === 'granted' ? 'Enabled' : notif.permission === 'denied' ? 'Blocked' : 'Not Requested'}
              </span>
              {notif.permission !== 'granted' && notif.permission !== 'denied' && (
                <button className="btn btn-primary" onClick={notif.requestPermission}>Enable Notifications</button>
              )}
              {notif.permission === 'granted' && (
                <button className="btn btn-secondary" onClick={notif.testNotification}>Test Notification</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Data Management */}
      <div className="card settings-section">
        <h3>Data Management</h3>
        {storageEstimate && (
          <div className="settings-row">
            <label>Approximate Browser Storage</label>
            <span>{(storageEstimate.usage / 1024 / 1024).toFixed(1)} MB used of {(storageEstimate.quota / 1024 / 1024).toFixed(0)} MB available</span>
          </div>
        )}
        <div className="settings-row">
          <label>Export/Import</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={exportAllData}><HiOutlineArrowDownTray /> Export JSON</button>
            <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}><HiOutlineArrowUpTray /> Import JSON</button>
            <input ref={fileRef} type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
          </div>
        </div>
        <div className="settings-row">
          <label>Clear All Data</label>
          <button className="btn btn-danger" onClick={clearData}><HiOutlineTrash /> Delete Everything</button>
        </div>
      </div>
    </div>
  );
}
