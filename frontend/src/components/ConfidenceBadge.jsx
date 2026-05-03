// frontend/src/components/ConfidenceBadge.jsx
import React from 'react';

export default function ConfidenceBadge({ score }) {
  let bgColor = 'bg-red-100';
  let textColor = 'text-red-800';
  let label = 'Very Low';

  if (score >= 80) {
    bgColor = 'bg-green-100';
    textColor = 'text-green-800';
    label = 'Very High';
  } else if (score >= 60) {
    bgColor = 'bg-blue-100';
    textColor = 'text-blue-800';
    label = 'High';
  } else if (score >= 40) {
    bgColor = 'bg-yellow-100';
    textColor = 'text-yellow-800';
    label = 'Medium';
  } else if (score >= 20) {
    bgColor = 'bg-orange-100';
    textColor = 'text-orange-800';
    label = 'Low';
  }

  return (
    <div className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${bgColor} ${textColor}`}>
      {score.toFixed(1)}% - {label}
    </div>
  );
}
