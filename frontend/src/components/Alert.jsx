// frontend/src/components/Alert.jsx
import React from 'react';

export default function Alert({ type = 'info', title, message, onClose }) {
  const alertConfig = {
    info: { icon: 'ℹ️', bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800' },
    success: { icon: '✅', bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800' },
    warning: { icon: '⚠️', bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800' },
    error: { icon: '❌', bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800' },
  };

  const config = alertConfig[type] || alertConfig.info;

  return (
    <div className={`${config.bg} border-2 ${config.border} rounded-lg p-4 ${config.text}`}>
      <div className="flex items-start gap-3">
        <span className="text-2xl">{config.icon}</span>
        <div className="flex-1">
          {title && <h3 className="font-semibold mb-1">{title}</h3>}
          <p className="text-sm">{message}</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-xl hover:opacity-50">✕</button>
        )}
      </div>
    </div>
  );
}
