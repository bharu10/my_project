// frontend/src/pages/TestScriptGenerator/ScriptResultsPage.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTestScriptGeneratorStore } from '../../store/testscriptGeneratorStore';
import { useAuthStore } from '../../store/authStore';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import ScriptEditor from '../../components/TestScriptGenerator/ScriptEditor';

const ScriptResultsPage = () => {
  const { storyId } = useParams();
  const navigate = useNavigate();
  const { accessToken } = useAuthStore();
  const { scripts, currentStory, isLoading, error, fetchScripts, deleteScript, clearError, scriptsCache } = useTestScriptGeneratorStore();
  const [selectedScriptId, setSelectedScriptId] = useState(null);
  const [exportFormat, setExportFormat] = useState('json');
  const [exporting, setExporting] = useState(false);

  // Memoized fetch function to avoid dependency issues
  const loadScripts = useCallback(async () => {
    if (storyId && accessToken) {
      await fetchScripts(storyId, accessToken);
    }
  }, [storyId, accessToken]);

  // Load scripts when storyId changes or component mounts
  useEffect(() => {
    loadScripts();
  }, [storyId]); // Only depend on storyId, not the function itself

  const handleDelete = async (scriptId) => {
    if (window.confirm('Are you sure you want to delete this script?')) {
      try {
        await deleteScript(storyId, scriptId, accessToken);
      } catch (err) {
        console.error('Delete failed:', err);
      }
    }
  };

  const handleExport = async () => {
    if (scripts.length === 0) {
      alert('No scripts to export');
      return;
    }
    setExporting(true);
    try {
      const { exportScript } = useTestScriptGeneratorStore.getState();
      // "Export All" = export all scripts in current story
      // If a script is selected, export only that one; otherwise export all
      const scriptIds = selectedScriptId ? [selectedScriptId] : scripts.map(s => s.id);
      
      if (scriptIds.length === 0) {
        alert('No scripts selected for export');
        setExporting(false);
        return;
      }
      
      await exportScript(scriptIds, exportFormat, accessToken, storyId);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  if (isLoading && !scripts.length) return <LoadingSpinner />;

  const selectedScript = scripts.find(s => s.id === selectedScriptId) || scripts[0];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/generate-script')}
            className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-semibold mb-4 px-3 py-2 hover:bg-indigo-50 rounded-lg transition"
          >
            <span className="text-xl">←</span> Back to Script Generator
          </button>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Generated Scripts</h1>
          {currentStory && (
            <p className="text-gray-600">{currentStory.title}</p>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex justify-between items-center">
            <span>{error}</span>
            <button onClick={clearError} className="text-sm font-semibold hover:underline">Dismiss</button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Total Scripts"
            value={scripts.length || 0}
            icon="📊"
          />
          <StatCard
            label="Average Confidence"
            value={scripts.length > 0 
              ? (scripts.reduce((sum, s) => sum + (s.confidence || 0), 0) / scripts.length).toFixed(1)
              : 0
            }
            icon="⭐"
          />
          <StatCard
            label="Frameworks"
            value={new Set(scripts.map(s => s.framework)).size || 0}
            icon="⚙️"
          />
          <StatCard
            label="Status"
            value={scripts.length > 0 ? 'Generated' : 'Ready'}
            icon="✅"
          />
        </div>

        {/* Export Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Export Scripts</h2>
          <div className="flex gap-4 items-end flex-wrap">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Format</label>
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
              </select>
            </div>
            <button
              onClick={handleExport}
              disabled={exporting || scripts.length === 0}
              className="px-6 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {exporting ? 'Exporting...' : 'Export'}
            </button>
          </div>
        </div>

        {/* Scripts Display */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Script List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gray-100 px-6 py-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Scripts ({scripts.length})</h3>
              </div>
              <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                {scripts.length === 0 ? (
                  <div className="px-6 py-4 text-center text-gray-500">
                    No scripts generated yet
                  </div>
                ) : (
                  scripts.map(script => (
                    <div
                      key={script.id}
                      onClick={() => setSelectedScriptId(script.id)}
                      className={`px-6 py-4 cursor-pointer transition border-l-4 ${
                        selectedScript?.id === script.id
                          ? 'bg-blue-50 border-blue-500'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-900 text-sm truncate flex-1">
                          {script.name}
                        </h4>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(script.id);
                          }}
                          className="ml-2 text-red-600 hover:text-red-800 font-semibold text-xs"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded font-semibold">
                          {script.framework}
                        </span>
                        <span className="inline-block px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded font-semibold">
                          {script.language}
                        </span>
                        <span className={`inline-block px-2 py-1 text-xs rounded font-semibold ${
                          script.confidence >= 80 ? 'bg-green-100 text-green-700' :
                          script.confidence >= 60 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {script.confidence}%
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Script Editor */}
          <div className="lg:col-span-2">
            {selectedScript ? (
              <ScriptEditor script={selectedScript} />
            ) : (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-gray-500">
                <p>Select a script to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScriptResultsPage;
