// frontend/src/components/FeatureGenerator/FeatureFileViewer.jsx
import React, { useState } from 'react';
import './FeatureFileViewer.css';

export default function FeatureFileViewer({ featureText, onEdit, editable = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(featureText);

  const handleSave = () => {
    onEdit(editText);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditText(featureText);
    setIsEditing(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(featureText);
    alert('Feature file copied to clipboard!');
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([featureText], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = 'feature-file.feature';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="feature-file-viewer">
      <div className="viewer-header">
        <h3>Gherkin Feature File</h3>
        <div className="viewer-actions">
          {editable && (
            <button
              className="btn-icon"
              onClick={() => setIsEditing(!isEditing)}
              title={isEditing ? 'Cancel Edit' : 'Edit Feature File'}
            >
              {isEditing ? '✕' : '✎'}
            </button>
          )}
          <button
            className="btn-icon"
            onClick={handleCopy}
            title="Copy to Clipboard"
          >
            📋
          </button>
          <button
            className="btn-icon"
            onClick={handleDownload}
            title="Download Feature File"
          >
            ⬇️
          </button>
        </div>
      </div>

      {isEditing ? (
        <div className="viewer-editor">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="feature-editor"
            placeholder="Edit your feature file..."
          />
          <div className="editor-actions">
            <button className="btn btn-primary" onClick={handleSave}>
              Save Changes
            </button>
            <button className="btn btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="viewer-content">
          <pre className="feature-text">{featureText}</pre>
        </div>
      )}

      <div className="viewer-stats">
        <div className="stat">
          <span className="stat-label">Lines:</span>
          <span className="stat-value">{featureText.split('\n').length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Characters:</span>
          <span className="stat-value">{featureText.length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Scenarios:</span>
          <span className="stat-value">{(featureText.match(/Scenario:/g) || []).length}</span>
        </div>
      </div>
    </div>
  );
}
