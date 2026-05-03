// frontend/src/components/FormCard.jsx
import React from 'react';

export default function FormCard({ title, subtitle, children, className = '' }) {
  return (
    <div className={`max-w-md w-full mx-auto ${className}`}>
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6 text-white">
          <h1 className="text-3xl font-bold">{title}</h1>
          {subtitle && <p className="text-blue-100 mt-2">{subtitle}</p>}
        </div>

        {/* Content */}
        <div className="p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
