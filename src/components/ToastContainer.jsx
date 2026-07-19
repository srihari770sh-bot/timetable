import React from 'react';
import { HiCheckCircle, HiExclamationCircle, HiInformationCircle, HiExclamationTriangle, HiXMark } from 'react-icons/hi2';

const iconMap = {
  success: <HiCheckCircle style={{ color: 'var(--success)' }} />,
  error:   <HiExclamationCircle style={{ color: 'var(--danger)' }} />,
  info:    <HiInformationCircle style={{ color: 'var(--info)' }} />,
  warning: <HiExclamationTriangle style={{ color: 'var(--warning)' }} />,
};

export default function ToastContainer({ toasts, onRemove }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-container">
      {toasts.map(toast => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          <span className="toast-icon">{iconMap[toast.type]}</span>
          <span>{toast.message}</span>
          <button className="toast-close" onClick={() => onRemove(toast.id)}>
            <HiXMark />
          </button>
        </div>
      ))}
    </div>
  );
}
