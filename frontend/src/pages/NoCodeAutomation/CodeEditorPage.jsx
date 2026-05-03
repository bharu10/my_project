// frontend/src/pages/NoCodeAutomation/CodeEditorPage.jsx
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import automationService from '../../services/automationService';

export default function CodeEditorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { generatedCode, recordingId, mode, language, framework } = location.state || {};

  const [code, setCode] = useState(generatedCode || '');
  const [executing, setExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [fixing, setFixing] = useState(false);
  const [error, setError] = useState(null);

  if (!generatedCode) {
    return (
      <div className="max-w-7xl mx-auto p-6 text-center py-20">
        <p className="text-xl text-gray-600">No code available. Please generate code first.</p>
        <button
          onClick={() => navigate('/admin/automation-generator')}
          className="mt-4 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg"
        >
          ← Back to Generator
        </button>
      </div>
    );
  }

  const executeCode = async () => {
    setExecuting(true);
    setError(null);
    setExecutionResult(null);

    try {
      const result = await automationService.executeCode(code, language, recordingId);
      setExecutionResult(result);

      if (result.status !== 'success') {
        setError(`Execution failed: ${result.error}`);
      }
    } catch (err) {
      setError(`Execution error: ${err.message}`);
      console.error(err);
    } finally {
      setExecuting(false);
    }
  };

  const fixCodeWithHealer = async () => {
    if (!executionResult?.error) {
      setError('No execution error to fix');
      return;
    }

    setFixing(true);
    setError(null);

    try {
      const fixResult = await automationService.fixCode(code, executionResult.error, language);

      if (fixResult.fixed) {
        setCode(fixResult.code);
        setError(null);
        setExecutionResult(null);
        // Auto-execute fixed code
        setTimeout(executeCode, 500);
      } else {
        setError('Could not automatically fix the code. Please review and adjust manually.');
      }
    } catch (err) {
      setError(`Fix error: ${err.message}`);
      console.error(err);
    } finally {
      setFixing(false);
    }
  };

  const downloadCode = () => {
    const element = document.createElement('a');
    const file = new Blob([code], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);

    const ext = language === 'python' ? 'py' : language === 'java' ? 'java' : 'js';
    element.download = `automation-test-${Date.now()}.${ext}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(code);
    // Show toast notification (optional)
    alert('Code copied to clipboard!');
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">💻 Code Editor</h1>
          <p className="text-gray-600 mt-1">
            Mode: <strong>{mode === 'recording' ? '🎥 Visual Recording' : mode === 'testcase' ? '📋 Test Case' : '✍️ Manual Steps'}</strong> | Language: <strong>{language}</strong> | Framework: <strong>{framework}</strong>
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/automation-generator')}
          className="px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition"
        >
          ← Back
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Code Editor */}
        <div className="bg-white rounded-lg shadow border-2 border-gray-200 overflow-hidden flex flex-col h-[600px]">
          <div className="bg-gray-900 text-white px-6 py-3 font-bold flex justify-between items-center">
            <span>📝 Generated Code ({language.toUpperCase()})</span>
            <div className="flex gap-2">
              <button
                onClick={copyToClipboard}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition"
              >
                📋 Copy
              </button>
              <button
                onClick={downloadCode}
                className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded transition"
              >
                ⬇️ Download
              </button>
            </div>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 p-4 font-mono text-sm border-none resize-none focus:outline-none focus:ring-0"
            spellCheck="false"
          />
        </div>

        {/* Execution Panel */}
        <div className="space-y-4 flex flex-col">
          {/* Execution Controls */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border-2 border-blue-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">🚀 Execution</h2>

            <button
              onClick={executeCode}
              disabled={executing || !code.trim()}
              className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition text-lg mb-3"
            >
              {executing ? '⏳ Executing...' : '▶️ Execute Code'}
            </button>

            {executionResult && executionResult.status === 'success' && (
              <button
                onClick={executeCode}
                className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-bold rounded-lg transition text-sm"
              >
                🔄 Execute Again
              </button>
            )}

            {executionResult && executionResult.status !== 'success' && (
              <button
                onClick={fixCodeWithHealer}
                disabled={fixing || !executionResult.error}
                className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-bold rounded-lg transition text-sm"
              >
                {fixing ? '⏳ Fixing...' : '🔧 Fix with MCP Healer'}
              </button>
            )}
          </div>

          {/* Execution Results */}
          {executionResult && (
            <div className={`rounded-lg p-6 border-2 ${
              executionResult.status === 'success'
                ? 'bg-green-50 border-green-200'
                : 'bg-red-50 border-red-200'
            }`}>
              <h3 className="font-bold text-lg text-gray-900 mb-3">
                {executionResult.status === 'success' ? '✅ Execution Successful' : '❌ Execution Failed'}
              </h3>

              {executionResult.logs && executionResult.logs.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-semibold text-gray-700 mb-2">Output Logs:</p>
                  <div className="bg-gray-900 text-green-400 p-3 rounded font-mono text-xs max-h-32 overflow-y-auto">
                    {executionResult.logs.map((log, i) => (
                      <div key={i}>{log}</div>
                    ))}
                  </div>
                </div>
              )}

              {executionResult.error && (
                <div className="mb-4">
                  <p className="text-sm font-semibold text-red-700 mb-2">Error:</p>
                  <div className="bg-red-100 text-red-700 p-3 rounded font-mono text-xs">
                    {executionResult.error}
                  </div>
                </div>
              )}

              <div className="text-xs text-gray-600">
                <p>Duration: {executionResult.duration?.toFixed(2)}ms</p>
                <p>Timestamp: {new Date(executionResult.timestamp).toLocaleString()}</p>
              </div>
            </div>
          )}

          {/* Error Messages */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
              <p className="text-red-700 font-semibold">⚠️ {error}</p>
            </div>
          )}

          {/* Info Panel */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded flex-1 flex flex-col justify-end">
            <p className="text-sm text-blue-700 mb-2">
              <strong>💡 Tips:</strong>
            </p>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>• Edit the code directly in the editor above</li>
              <li>• Click "Execute" to run the code via MCP Playwright</li>
              <li>• If execution fails, use "Fix with MCP Healer" for auto-fixes</li>
              <li>• Download or copy the code when ready to use</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
