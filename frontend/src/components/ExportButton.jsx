// frontend/src/components/ExportButton.jsx
import React from 'react';

export default function ExportButton({ format, onClick, disabled = false, loading = false }) {
  const formatConfig = {
    excel: { icon: '📊', label: 'Excel', color: 'bg-green-600 hover:bg-green-700' },
    json: { icon: '{ }', label: 'JSON', color: 'bg-blue-600 hover:bg-blue-700' },
    csv: { icon: '📈', label: 'CSV', color: 'bg-purple-600 hover:bg-purple-700' },
  };

  const config = formatConfig[format] || formatConfig.excel;

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`${config.color} text-white px-4 py-2 rounded-lg font-semibold transition disabled:opacity-50 flex items-center gap-2`}
    >
      <span>{config.icon}</span>
      {loading ? 'Exporting...' : `Export ${config.label}`}
    </button>
  );
}
