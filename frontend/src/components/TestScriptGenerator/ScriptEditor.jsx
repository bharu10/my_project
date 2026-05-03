// frontend/src/components/TestScriptGenerator/ScriptEditor.jsx
import React, { useState } from 'react';

const ScriptEditor = ({ script }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (script.scriptText) {
      navigator.clipboard.writeText(script.scriptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadScript = () => {
    // Determine file extension based on language
    const extensionMap = {
      'javascript': 'js',
      'typescript': 'ts',
      'python': 'py',
      'java': 'java',
      'csharp': 'cs',
      'ruby': 'rb',
      'go': 'go'
    };
    const extension = extensionMap[script.language] || 'txt';
    
    const element = document.createElement('a');
    const file = new Blob([script.scriptText || ''], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${script.framework || 'script'}-${(script.name || 'test').replace(/\s+/g, '-')}.${extension}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full max-h-96">
      {/* Header */}
      <div className="bg-gray-100 px-6 py-4 border-b border-gray-200">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-gray-900">{script.name}</h3>
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className={`px-3 py-1 text-sm font-semibold rounded transition ${
                copied
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
            <button
              onClick={downloadScript}
              className="px-3 py-1 text-sm font-semibold bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
            >
              ⬇️ Download
            </button>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded font-semibold">
            {script.framework || 'unknown'}
          </span>
          <span className="inline-block px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded font-semibold">
            {script.language || 'unknown'}
          </span>
          <span className={`inline-block px-2 py-1 text-xs rounded font-semibold ${
            (script.confidence || 0) >= 80 ? 'bg-green-100 text-green-700' :
            (script.confidence || 0) >= 60 ? 'bg-yellow-100 text-yellow-700' :
            'bg-red-100 text-red-700'
          }`}>
            {script.confidence || 0}% Confidence
          </span>
        </div>
      </div>

      {/* Code Display */}
      <pre className="flex-1 overflow-auto px-6 py-4 bg-gray-900 text-gray-100 text-sm font-mono whitespace-pre-wrap break-words">
        <code>{script.scriptText}</code>
      </pre>

      {/* Footer */}
      <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 text-xs text-gray-600">
        <div className="flex justify-between">
          <span>Created: {script.created_at ? new Date(script.created_at).toLocaleString() : 'N/A'}</span>
          <span className="capitalize">{script.status || 'generated'}</span>
        </div>
      </div>
    </div>
  );
};

export default ScriptEditor;
