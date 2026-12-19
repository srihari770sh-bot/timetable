import React, { useState } from 'react';
import { HiOutlinePlus, HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineXMark } from 'react-icons/hi2';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId, getDaysInMonth, getFirstDayOfMonth, isSameDay } from '../utils/helpers';
import './MonthlyPlanner.css';
import { exportObjectListPdf } from '../utils/pdf';
import { HiOutlineArrowDownTray } from 'react-icons/hi2';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export default function MonthlyPlanner({ toast }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [events, setEvents] = useLocalStorage('sp_monthly_events', []);
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventColor, setEventColor] = useState('#6366f1');

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const today = new Date();

  const prev = () => { if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1); };
  const next = () => { if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1); };

  const openDay = (day) => {
    setSelectedDate(new Date(year, month, day));
    setEventTitle('');
    setShowModal(true);
  };

  const addEvent = () => {
    if (!eventTitle.trim()) return;
    const ev = { id: generateId(), title: eventTitle.trim(), date: selectedDate.toISOString().split('T')[0], color: eventColor };
    setEvents([...events, ev]);
    setEventTitle('');
    toast?.success('Event added!');
  };

  const removeEvent = (id) => {
    setEvents(events.filter(e => e.id !== id));
  };

  const getEventsForDay = (day) => {
    const ds = new Date(year, month, day).toISOString().split('T')[0];
    return events.filter(e => e.date === ds);
  };

  const blanks = Array.from({ length: firstDay === 0 ? 6 : firstDay - 1 });
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="monthly-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly Planner</h1>
          <p className="page-subtitle">Bird's eye view of your month</p>
        </div>
        <button className="btn btn-secondary" onClick={() => exportObjectListPdf(`Monthly Planner — ${MONTHS[month]} ${year}`, events.filter(e => e.date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)).map(e => `${e.date} — ${e.title}`), `monthly-planner-${year}-${month + 1}.pdf`)}><HiOutlineArrowDownTray /> Export PDF</button>
      </div>

      <div className="month-nav card">
        <button className="btn btn-ghost" onClick={prev}><HiOutlineChevronLeft /></button>
        <h2>{MONTHS[month]} {year}</h2>
        <button className="btn btn-ghost" onClick={next}><HiOutlineChevronRight /></button>
      </div>

      <div className="cal-grid">
        {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => (
          <div key={d} className="cal-header">{d}</div>
        ))}
        {blanks.map((_, i) => <div key={`b${i}`} className="cal-cell empty" />)}
        {days.map(day => {
          const isToday = isSameDay(new Date(year, month, day), today);
          const dayEvents = getEventsForDay(day);
          return (
            <div key={day} className={`cal-cell ${isToday ? 'today' : ''}`} onClick={() => openDay(day)}>
              <span className="cal-day">{day}</span>
              <div className="cal-events">
                {dayEvents.slice(0, 3).map(ev => (
                  <div key={ev.id} className="cal-event-dot" style={{ background: ev.color }} title={ev.title} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {showModal && selectedDate && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}><HiOutlineXMark /></button>
            </div>
            <div className="modal-body">
              <div className="add-event-row">
                <input placeholder="Add event..." value={eventTitle} onChange={e => setEventTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && addEvent()} />
                <input type="color" value={eventColor} onChange={e => setEventColor(e.target.value)} className="color-input" />
                <button className="btn btn-primary btn-sm" onClick={addEvent}><HiOutlinePlus /></button>
              </div>
              <div className="event-list">
                {getEventsForDay(selectedDate.getDate()).map(ev => (
                  <div key={ev.id} className="event-item">
                    <span className="event-dot" style={{ background: ev.color }} />
                    <span>{ev.title}</span>
                    <button className="btn btn-icon btn-sm" onClick={() => removeEvent(ev.id)}><HiOutlineXMark /></button>
                  </div>
                ))}
                {getEventsForDay(selectedDate.getDate()).length === 0 && (
                  <p style={{ color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)', textAlign: 'center', padding: 16 }}>No events</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
