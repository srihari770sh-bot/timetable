import React, { useState, useEffect, useRef } from 'react';
import { HiOutlinePlay, HiOutlinePause, HiOutlineArrowPath, HiOutlineClock } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId } from '../utils/helpers';
import './StudyTimer.css';

const MODES = { pomodoro: 25 * 60, shortBreak: 5 * 60, longBreak: 15 * 60 };

export default function StudyTimer({ toast }) {
  const [mode, setMode] = useState('pomodoro');
  const [timeLeft, setTimeLeft] = useState(MODES.pomodoro);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useLocalStorage('sp_study_sessions', []);
  const [timerType, setTimerType] = useState('pomodoro'); // pomodoro | stopwatch | countdown
  const [customMins, setCustomMins] = useState(25);
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        if (timerType === 'stopwatch') {
          setStopwatchTime(prev => prev + 1);
        } else {
          setTimeLeft(prev => {
            if (prev <= 1) {
              clearInterval(intervalRef.current);
              setRunning(false);
              const duration = timerType === 'pomodoro' ? MODES[mode] : customMins * 60;
              setSessions([...sessions, { id: generateId(), type: mode, duration: Math.round(duration / 60), date: new Date().toISOString() }]);
              toast?.success('⏰ Timer completed!');
              try { new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU'+btoa('beep')).play(); } catch {}
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, timerType, mode]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const reset = () => {
    setRunning(false);
    if (timerType === 'stopwatch') setStopwatchTime(0);
    else if (timerType === 'pomodoro') setTimeLeft(MODES[mode]);
    else setTimeLeft(customMins * 60);
  };

  const switchMode = (m) => {
    setMode(m);
    setRunning(false);
    setTimeLeft(MODES[m]);
    setTimerType('pomodoro');
  };

  const startCountdown = () => {
    setTimerType('countdown');
    setTimeLeft(customMins * 60);
    setRunning(false);
  };

  const currentTime = timerType === 'stopwatch' ? stopwatchTime : timeLeft;
  const totalTime = timerType === 'pomodoro' ? MODES[mode] : customMins * 60;
  const progress = timerType === 'stopwatch' ? 0 : ((totalTime - timeLeft) / totalTime) * 100;

  const totalStudyMins = sessions.reduce((s, sess) => s + (sess.duration || 0), 0);
  const todaySessions = sessions.filter(s => s.date?.startsWith(new Date().toISOString().split('T')[0]));
  const todayMins = todaySessions.reduce((s, sess) => s + (sess.duration || 0), 0);

  return (
    <div className="timer-page">
      <div className="page-header">
        <h1 className="page-title">Study Timer</h1>
        <p className="page-subtitle">Focus, study, and track your sessions</p>
      </div>

      {/* Type Tabs */}
      <div className="timer-tabs">
        <button className={`tab-btn ${timerType === 'pomodoro' ? 'active' : ''}`} onClick={() => { setTimerType('pomodoro'); reset(); setTimeLeft(MODES[mode]); }}>Pomodoro</button>
        <button className={`tab-btn ${timerType === 'stopwatch' ? 'active' : ''}`} onClick={() => { setTimerType('stopwatch'); setRunning(false); setStopwatchTime(0); }}>Stopwatch</button>
        <button className={`tab-btn ${timerType === 'countdown' ? 'active' : ''}`} onClick={() => startCountdown()}>Countdown</button>
      </div>

      {/* Pomodoro Mode Buttons */}
      {timerType === 'pomodoro' && (
        <div className="pomo-modes">
          {Object.entries({ pomodoro: 'Focus', shortBreak: 'Short Break', longBreak: 'Long Break' }).map(([k, v]) => (
            <button key={k} className={`pomo-mode-btn ${mode === k ? 'active' : ''}`} onClick={() => switchMode(k)}>{v}</button>
          ))}
        </div>
      )}

      {/* Countdown Custom Input */}
      {timerType === 'countdown' && !running && (
        <div className="countdown-input">
          <input type="number" value={customMins} onChange={e => { setCustomMins(Number(e.target.value)); setTimeLeft(Number(e.target.value) * 60); }} min="1" max="240" />
          <span>minutes</span>
        </div>
      )}

      {/* Timer Display */}
      <div className="timer-display">
        <svg className="timer-ring" viewBox="0 0 200 200">
          <circle className="timer-ring-bg" cx="100" cy="100" r="90" />
          <circle
            className="timer-ring-fg"
            cx="100" cy="100" r="90"
            strokeDasharray={`${2 * Math.PI * 90}`}
            strokeDashoffset={`${2 * Math.PI * 90 * (1 - progress / 100)}`}
          />
        </svg>
        <div className="timer-time">{formatTimer(currentTime)}</div>
      </div>

      {/* Controls */}
      <div className="timer-controls">
        <button className="btn btn-primary btn-lg timer-play" onClick={() => setRunning(!running)}>
          {running ? <HiOutlinePause /> : <HiOutlinePlay />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button className="btn btn-secondary" onClick={reset}><HiOutlineArrowPath /> Reset</button>
      </div>

      {/* Stats */}
      <div className="timer-stats">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1' }}><HiOutlineClock /></div>
          <div>
            <div className="stat-value">{Math.floor(totalStudyMins / 60)}h {totalStudyMins % 60}m</div>
            <div className="stat-label">Total Study Time</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981' }}><HiOutlineClock /></div>
          <div>
            <div className="stat-value">{todayMins}m</div>
            <div className="stat-label">Today</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}><HiOutlineClock /></div>
          <div>
            <div className="stat-value">{sessions.length}</div>
            <div className="stat-label">Total Sessions</div>
          </div>
        </div>
      </div>

      {/* Sessions History */}
      {sessions.length > 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <h3 style={{ marginBottom: 12, fontWeight: 600 }}>Recent Sessions</h3>
          <div className="session-list">
            {sessions.slice(-10).reverse().map(s => (
              <div key={s.id} className="session-item">
                <span className="badge badge-accent">{s.type}</span>
                <span>{s.duration} min</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
                  {new Date(s.date).toLocaleDateString()} {new Date(s.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
