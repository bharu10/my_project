// frontend/src/components/FeatureGenerator/ScriptViewerEditor.jsx
import React, { useState } from 'react';
import './ScriptViewerEditor.css';

export default function ScriptViewerEditor({ scripts }) {
  const [selectedScriptIndex, setSelectedScriptIndex] = useState(0);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const selectedScript = scripts[selectedScriptIndex];

  const handleCopy = (index) => {
    navigator.clipboard.writeText(scripts[index].scriptText);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleDownload = (index) => {
    const script = scripts[index];
    const element = document.createElement('a');
    const file = new Blob([script.scriptText], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `test-script-${script.framework}-${script.language}${script.format || '.js'}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleCopyAll = () => {
    const allScripts = scripts
      .map((script) => `\n--- ${script.framework.toUpperCase()} / ${script.language.toUpperCase()} ---\n${script.scriptText}`)
      .join('\n\n');
    navigator.clipboard.writeText(allScripts);
    alert('All scripts copied to clipboard!');
  };

  const handleDownloadAll = () => {
    const allScripts = scripts
      .map((script) => `\n--- ${script.framework.toUpperCase()} / ${script.language.toUpperCase()} ---\n${script.scriptText}`)
      .join('\n\n');
    const element = document.createElement('a');
    const file = new Blob([allScripts], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = 'test-scripts-all.txt';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="script-viewer-editor">
      <div className="viewer-header">
        <h3>Generated Test Scripts</h3>
        <div className="header-actions">
          {scripts.length > 1 && (
            <>
              <button
                className="btn-action"
                onClick={handleCopyAll}
                title="Copy all scripts"
              >
                📋 Copy All
              </button>
              <button
                className="btn-action"
                onClick={handleDownloadAll}
                title="Download all scripts"
              >
                ⬇️ Download All
              </button>
            </>
          )}
        </div>
      </div>

      <div className="scripts-container">
        {/* Script Tabs */}
        <div className="script-tabs">
          {scripts.map((script, index) => (
            <button
              key={index}
              className={`script-tab ${index === selectedScriptIndex ? 'active' : ''}`}
              onClick={() => setSelectedScriptIndex(index)}
            >
              <span className="tab-label">
                {script.framework.toUpperCase()}
              </span>
              <span className="tab-language">
                {script.language}
              </span>
            </button>
          ))}
        </div>

        {/* Script Editor */}
        {selectedScript && (
          <div className="script-editor-wrapper">
            <div className="editor-info">
              <div className="info-item">
                <span className="info-label">Framework:</span>
                <span className="info-value">{selectedScript.framework}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Language:</span>
                <span className="info-value">{selectedScript.language}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Lines:</span>
                <span className="info-value">{selectedScript.scriptText.split('\n').length}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Characters:</span>
                <span className="info-value">{selectedScript.scriptText.length}</span>
              </div>
            </div>

            <div className="script-content">
              <textarea
                value={selectedScript.scriptText}
                readOnly
                className="script-text"
              />
            </div>

            <div className="editor-actions">
              <button
                className={`btn btn-action ${copiedIndex === selectedScriptIndex ? 'copied' : ''}`}
                onClick={() => handleCopy(selectedScriptIndex)}
              >
                {copiedIndex === selectedScriptIndex ? '✓ Copied' : '📋 Copy'}
              </button>
              <button
                className="btn btn-download"
                onClick={() => handleDownload(selectedScriptIndex)}
              >
                ⬇️ Download
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="scripts-summary">
        <h4>Summary</h4>
        <div className="summary-items">
          <div className="summary-item">
            <span className="summary-label">Total Scripts:</span>
            <span className="summary-value">{scripts.length}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Frameworks:</span>
            <span className="summary-value">
              {[...new Set(scripts.map((s) => s.framework))].join(', ')}
            </span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Languages:</span>
            <span className="summary-value">
              {[...new Set(scripts.map((s) => s.language))].join(', ')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
