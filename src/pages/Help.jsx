import React, { useState } from 'react';
import { HiOutlineChevronDown, HiOutlineChevronUp, HiOutlineCommandLine } from 'react-icons/hi2';
import './Help.css';

const faqs = [
  { q: 'How is my data stored?', a: 'All your data is stored locally in your browser\'s Local Storage. Nothing is sent to any server. Your data stays private on your device.' },
  { q: 'Can I export my data?', a: 'Yes! Go to Settings, Data Management, Export JSON. This will download a backup file with all your data.' },
  { q: 'Can I import a backup?', a: 'Yes! Go to Settings, Data Management, Import JSON. Select your previously exported JSON file and all data will be restored.' },
  { q: 'Will I lose data if I clear browser cache?', a: 'Yes, clearing browser data (including Local Storage) will delete all your planner data. We recommend exporting a backup regularly.' },
  { q: 'How does the Pomodoro timer work?', a: 'The Pomodoro technique uses 25-minute focus sessions followed by 5-minute breaks. After 4 sessions, take a longer 15-minute break. The timer tracks your sessions automatically.' },
  { q: 'What are streaks?', a: 'Streaks count consecutive days where you have completed at least one habit. They help you stay motivated and build consistency.' },
  { q: 'Can I use this on mobile?', a: 'Yes! The app is fully responsive and works on phones, tablets, and desktops.' },
  { q: 'Is this app free?', a: 'Yes, it is completely free and open-source. No hidden costs or premium features.' },
];

const shortcuts = [
  { keys: ['Ctrl', 'K'], action: 'Search everything' },
  { keys: ['Ctrl', 'N'], action: 'Create new item' },
  { keys: ['Ctrl', 'D'], action: 'Toggle dark mode' },
  { keys: ['Ctrl', '1'], action: 'Go to Dashboard' },
  { keys: ['Ctrl', '2'], action: 'Go to Daily Planner' },
  { keys: ['Ctrl', '3'], action: 'Go to Timetable' },
  { keys: ['Esc'], action: 'Close modal/form' },
];

export default function Help() {
  const [openIdx, setOpenIdx] = useState(null);

  return (
    <div className="help-page">
      <div className="page-header">
        <h1 className="page-title">Help & FAQ</h1>
        <p className="page-subtitle">Everything you need to know</p>
      </div>

      {/* FAQ */}
      <div className="card faq-section">
        <h3>Frequently Asked Questions</h3>
        <div className="faq-list">
          {faqs.map((faq, i) => (
            <div key={i} className={`faq-item ${openIdx === i ? 'open' : ''}`}>
              <button className="faq-question" onClick={() => setOpenIdx(openIdx === i ? null : i)}>
                <span>{faq.q}</span>
                {openIdx === i ? <HiOutlineChevronUp /> : <HiOutlineChevronDown />}
              </button>
              {openIdx === i && <div className="faq-answer">{faq.a}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="card shortcuts-section">
        <h3><HiOutlineCommandLine /> Keyboard Shortcuts</h3>
        <div className="shortcuts-list">
          {shortcuts.map((s, i) => (
            <div key={i} className="shortcut-item">
              <div className="shortcut-keys">
                {s.keys.map(k => <kbd key={k}>{k}</kbd>)}
              </div>
              <span>{s.action}</span>
            </div>
          ))}
        </div>
      </div>

      {/* About */}
      <div className="card about-section">
        <h3>About StudyFlow</h3>
        <p>StudyFlow is a premium, privacy-first student productivity planner. Built with React and powered by Local Storage. No accounts, no servers, no tracking.</p>
        <p style={{ marginTop: 8, color: 'var(--text-tertiary)' }}>Version 1.0.0</p>
      </div>
    </div>
  );
}