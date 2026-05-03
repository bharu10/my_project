// frontend/src/components/RegressionTestcasesPanel.jsx
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import LoadingSpinner from './LoadingSpinner';
import { TestcaseDetailsModal } from './TestcaseDetailsModal';

export const RegressionTestcasesPanel = ({ 
  userStory = null, 
  searchMethod = 'hybrid',
  maxCount = 5,
  onCountChange,
  onTestcasesRetrieved 
}) => {
  const { token } = useAuthStore();
  const [regressionTestcases, setRegressionTestcases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedTestcases, setSelectedTestcases] = useState([]);
  const [selectedTestcaseDetail, setSelectedTestcaseDetail] = useState(null);

  // Auto-fetch when userStory changes and has required fields
  useEffect(() => {
    if (userStory?.title && userStory?.description) {
      fetchRegressionTestcases();
    }
  }, [userStory?.title, userStory?.description, searchMethod, maxCount]);

  const fetchRegressionTestcases = async () => {
    if (!userStory || !userStory.title || !token) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:8000/api/rag/regression-testcases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: userStory.title,
          description: userStory.description,
          acceptanceCriteria: userStory.acceptanceCriteria || [],
          searchMethod: searchMethod,
          count: maxCount
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch regression testcases: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setRegressionTestcases(data.data.testcases || []);
        if (onTestcasesRetrieved) {
          onTestcasesRetrieved(data.data.testcases || []);
        }
      } else {
        setError(data.error || 'Failed to retrieve regression testcases');
      }
    } catch (err) {
      setError(err.message || 'Error fetching regression testcases');
      console.error('Regression testcases error:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleTestcaseSelection = (testcaseId) => {
    setSelectedTestcases(prev => {
      if (prev.includes(testcaseId)) {
        return prev.filter(id => id !== testcaseId);
      } else {
        return [...prev, testcaseId];
      }
    });
  };

  if (!userStory || !userStory.title) {
    return null;
  }

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg border-2 border-indigo-200 p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <span className="text-2xl">📚</span> Regression Testcases
          </h3>
          <p className="text-sm text-gray-600 mt-1">Related testcases from MongoDB knowledge base</p>
        </div>
      </div>

      {/* Count Selector */}
      <div className="flex items-center justify-between text-sm text-gray-600 bg-blue-50 rounded-lg p-3">
        <span>📊 Retrieving <strong>{maxCount}</strong> testcase(s)</span>
        <span className="text-xs italic">Controlled from settings above</span>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-red-700"><strong>⚠️ Error:</strong> {error}</p>
        </div>
      )}

      {/* Results */}
      <div>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner />
            <span className="ml-3 text-gray-600">Searching MongoDB knowledge base...</span>
          </div>
        ) : regressionTestcases.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-700">
              Found {regressionTestcases.length} relevant testcase(s)
            </p>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {regressionTestcases.map((testcase, idx) => (
                <div
                  key={testcase.id}
                  className="bg-white rounded-lg p-4 border border-indigo-200 hover:border-indigo-400 transition cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedTestcases.includes(testcase.id)}
                      onChange={() => toggleTestcaseSelection(testcase.id)}
                      className="mt-1 w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                    <div className="flex-grow">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-gray-900">{idx + 1}. {testcase.title}</h4>
                          <p className="text-sm text-gray-600 mt-1 line-clamp-2">{testcase.content}</p>
                        </div>
                        <div className="flex gap-2">
                          <span className="inline-block px-2 py-1 bg-indigo-100 text-indigo-800 text-xs font-medium rounded whitespace-nowrap">
                            {testcase.domain}
                          </span>
                          {testcase.testLevel && (
                            <span className="inline-block px-2 py-1 bg-purple-100 text-purple-800 text-xs font-medium rounded whitespace-nowrap">
                              {testcase.testLevel}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 mt-2 text-xs text-gray-500">
                        <span>📊 Relevance: {testcase.relevanceScore}%</span>
                        {testcase.qualityScore && <span>⭐ Quality: {testcase.qualityScore}/100</span>}
                        <span>🔍 {testcase.searchMethod}</span>
                      </div>
                      <button
                        onClick={() => setSelectedTestcaseDetail(testcase)}
                        className="mt-2 px-3 py-1 bg-indigo-500 text-white text-xs font-medium rounded hover:bg-indigo-600 transition"
                      >
                        👁️ View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>📭 No regression testcases found</p>
            <p className="text-sm mt-1">Testcases will appear here once the knowledge base is populated</p>
          </div>
        )}
      </div>

      {/* Selection Summary */}
      {selectedTestcases.length > 0 && (
        <div className="bg-indigo-100 border border-indigo-300 rounded-lg p-3">
          <p className="text-indigo-900 font-medium">
            ✓ {selectedTestcases.length} testcase(s) selected for regression testing
          </p>
        </div>
      )}

      {/* Testcase Details Modal */}
      {selectedTestcaseDetail && (
        <TestcaseDetailsModal 
          testcase={selectedTestcaseDetail}
          onClose={() => setSelectedTestcaseDetail(null)}
          isGenerated={false}
        />
      )}
    </div>
  );
};
