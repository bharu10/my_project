// frontend/src/rag_pipeline/pages/ResultsPage.jsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useTestCaseStore } from '../../store/testcaseStore';
import { useRAGStore } from '../store/ragStore';
import TestCaseTable from '../../components/TestCaseTable';
import FeedbackRecorder from '../../components/FeedbackRecorder';
import { TestcaseDetailsModal } from '../../components/TestcaseDetailsModal';
import RAGIngestionStatus from '../components/RAGIngestionStatus';

function ResultsPage() {
  const navigate = useNavigate();
  const { storyId } = useParams();
  console.log('🔍 ResultsPage: storyId from params:', storyId, 'type:', typeof storyId);
  const { accessToken } = useAuthStore();
  const { testCases, currentStory, fetchTestCases, deleteTestCase, isLoading } = useTestCaseStore();
  const { regressionTestcases } = useRAGStore();
  const [exportFormat, setExportFormat] = useState('json');
  const [exporting, setExporting] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState({ open: false, testCaseId: null });
  const [expandRetrievedCases, setExpandRetrievedCases] = useState(false);
  const [selectedTestCaseDetail, setSelectedTestCaseDetail] = useState(null);
  const [selectedRegressionTestcase, setSelectedRegressionTestcase] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [ingesting, setIngesting] = useState(false);
  const [ingestMessage, setIngestMessage] = useState('');
  const [ingestionMetrics, setIngestionMetrics] = useState(null);
  const [generationResponse, setGenerationResponse] = useState(null);

  useEffect(() => {
    console.log('🔍 ResultsPage: Component mounted, fetching test cases for storyId:', storyId);
    fetchTestCases(storyId, accessToken);
    // Fetch ingestion metrics
    fetchIngestionMetrics();
    // Check if we have generation response in session
    const genResponse = sessionStorage.getItem('lastGenerationResponse');
    if (genResponse) {
      try {
        const parsed = JSON.parse(genResponse);
        setGenerationResponse(parsed);
        sessionStorage.removeItem('lastGenerationResponse');
      } catch (e) {
        console.debug('Could not parse generation response');
      }
    }
  }, [storyId, accessToken, fetchTestCases]);

  const fetchIngestionMetrics = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/rag/ingestion/status', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setIngestionMetrics(data.data);
      }
    } catch (error) {
      console.debug('Failed to fetch ingestion metrics:', error);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const endpoint = `http://localhost:8000/api/export/${exportFormat}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ storyId })
      });

      if (!response.ok) throw new Error('Export failed');

      // Download file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `test-cases-${Date.now()}.${exportFormat === 'json' ? 'json' : 'xlsx'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleViewTestCase = (testCase) => {
    setSelectedTestCaseDetail(testCase);
  };

  const handleViewRegressionTestcase = (testcase) => {
    setSelectedRegressionTestcase(testcase);
  };

  const handleEvaluateDeepEval = () => {
    // Store testcases in sessionStorage for DeepEval page
    sessionStorage.setItem('recent_testcases', JSON.stringify(safeTestCases));
    navigate('/deepeval/evaluate');
  };

  const safeTestCases = Array.isArray(testCases) ? testCases : [];
  console.log('🔍 ResultsPage: safeTestCases length:', safeTestCases.length, 'testCases:', testCases);
  const avgConfidence = safeTestCases.length > 0
    ? Math.round(safeTestCases.reduce((sum, tc) => sum + (tc.confidence_score || 0), 0) / safeTestCases.length)
    : 0;

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((selectedId) => selectedId !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === safeTestCases.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(safeTestCases.map((tc) => tc.id || tc._id).filter(Boolean));
    }
  };

  const handleIngestSelected = async () => {
    if (selectedIds.length === 0) {
      setIngestMessage('Select at least one test case to ingest.');
      return;
    }

    setIngesting(true);
    setIngestMessage('');

    try {
      const selectedCases = safeTestCases.filter((tc) => selectedIds.includes(tc.id || tc._id));
      const payload = { selectedTestCases: selectedCases, story: currentStory || { id: storyId } };
      console.debug('Ingest API payload:', payload);
      const response = await fetch('http://localhost:8000/api/rag/ingest/new', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message = data?.error?.message || data?.message || response.statusText || 'Ingest request failed';
        console.error('Ingest failed response:', response.status, message, data);
        throw new Error(message);
      }

      console.debug('Ingest successful response:', data);
      setIngestMessage('Selected test cases ingested successfully.');
      setSelectedIds([]);
    } catch (error) {
      console.error('Ingest failed:', error);
      setIngestMessage(`Ingest failed: ${error.message}`);
    } finally {
      setIngesting(false);
    }
  };

  const handleIngestRow = async (testCase) => {
    setIngesting(true);
    setIngestMessage('');

    try {
      const payload = { selectedTestCases: [testCase], story: currentStory || { id: storyId } };
      console.debug('Single ingest API payload:', payload);
      const response = await fetch('http://localhost:8000/api/rag/ingest/new', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message = data?.error?.message || data?.message || response.statusText || 'Ingest request failed';
        console.error('Ingest failed response:', response.status, message, data);
        throw new Error(message);
      }

      console.debug('Single ingest successful response:', data);
      setIngestMessage('Test case ingested successfully.');
    } catch (error) {
      console.error('Ingest failed:', error);
      setIngestMessage(`Ingest failed: ${error.message}`);
    } finally {
      setIngesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Story Summary */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg transition"
          >
            ← Back
          </button>
          <button
            onClick={() => navigate('/admin/rag-generate', { state: { currentStory } })}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition"
          >
            ⚡ Generate More
          </button>
        </div>
        <h1 className="text-3xl font-bold mb-4">{currentStory?.title}</h1>
        <p className="text-gray-700 mb-6">{currentStory?.description}</p>
        <div className="grid md:grid-cols-3 gap-4 text-center">
          <div className="bg-indigo-50 p-4 rounded">
            <div className="text-3xl font-bold text-indigo-600">{safeTestCases.length}</div>
            <div className="text-sm text-gray-600">Test Cases Generated</div>
          </div>
          <div className="bg-green-50 p-4 rounded">
            <div className="text-3xl font-bold text-green-600">{avgConfidence}%</div>
            <div className="text-sm text-gray-600">Average Confidence</div>
          </div>
          <div className="bg-blue-50 p-4 rounded">
            <div className="text-3xl font-bold text-blue-600">
              {Array.isArray(currentStory?.acceptanceCriteria) ? currentStory.acceptanceCriteria.length : 0}
            </div>
            <div className="text-sm text-gray-600">Acceptance Criteria</div>
          </div>
        </div>
      </div>

      {/* RAG Ingestion Status - Show auto-ingestion results */}
      {generationResponse?.ragIngestion && (
        <RAGIngestionStatus 
          ingestionData={generationResponse.ragIngestion}
          isAutomatic={true}
        />
      )}

      {/* Alternative: Show general ingestion metrics if available */}
      {!generationResponse?.ragIngestion && ingestionMetrics && (
        <RAGIngestionStatus 
          ingestionData={ingestionMetrics}
          isAutomatic={true}
        />
      )}

      {/* Retrieved Regression Testcases Context */}
      {regressionTestcases && regressionTestcases.length > 0 && (
        <div className="card border-2 border-amber-200 bg-amber-50">
          <button
            onClick={() => setExpandRetrievedCases(!expandRetrievedCases)}
            className="w-full text-left pb-4 mb-4 border-b-2 border-amber-200"
          >
            <h2 className="text-xl font-bold inline-flex items-center gap-2">
              {expandRetrievedCases ? '▼' : '▶'} 📚 Retrieved Regression Context ({regressionTestcases.length})
            </h2>
            <p className="text-sm text-gray-600 mt-1">These testcases from MongoDB were used as context to generate new cases</p>
          </button>
          
          {expandRetrievedCases && (
            <div className="space-y-3">
              {regressionTestcases.map((tc, idx) => (
                <div key={tc._id || idx} className="bg-white p-3 rounded border-l-4 border-amber-400">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{tc.title || `Test Case ${idx + 1}`}</h4>
                      <p className="text-sm text-gray-600 mt-1">{tc.description || tc.content}</p>
                    </div>
                    <div className="flex gap-2 items-center ml-4">
                      {tc.score && (
                        <div className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-semibold">
                          Score: {tc.score.toFixed(1)}
                        </div>
                      )}
                      <button
                        onClick={() => handleViewRegressionTestcase(tc)}
                        className="text-indigo-600 hover:text-indigo-800 font-semibold text-sm px-2 py-1 hover:bg-indigo-50 rounded transition whitespace-nowrap"
                      >
                        👁️ View
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Export Controls */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Export Test Cases</h2>
        <div className="flex gap-4">
          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value)}
            className="form-input flex-1"
          >
            <option value="json">JSON</option>
            <option value="excel">Excel (.xlsx)</option>
            <option value="csv">CSV</option>
          </select>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="btn-primary px-8"
          >
            {exporting ? 'Exporting...' : 'Export'}
          </button>
        </div>
      </div>

      {/* DeepEval Evaluation Section */}
      <div className="card bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold mb-2 text-purple-900">🎯 Evaluate Test Cases Quality</h2>
            <p className="text-sm text-purple-700">
              Use DeepEval metrics to assess answer relevancy, bias, faithfulness, and more
            </p>
          </div>
          <button
            onClick={handleEvaluateDeepEval}
            disabled={safeTestCases.length === 0}
            className="ml-4 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            📊 Start Evaluation
          </button>
        </div>
      </div>

      {/* Test Cases Table */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Generated Test Cases</h2>
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-gray-700">
              {safeTestCases.length} generated test cases
            </span>
            <span className="text-sm text-gray-700">
              {selectedIds.length} selected
            </span>
          </div>
          <button
            onClick={handleIngestSelected}
            disabled={ingesting || selectedIds.length === 0}
            className="btn-primary px-5 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {ingesting ? 'Ingesting...' : 'Ingest Selected'}
          </button>
        </div>
        {ingestMessage && (
          <div className="mb-4 rounded border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
            {ingestMessage}
          </div>
        )}
        {isLoading ? (
          <div className="flex justify-center py-8">
            <span className="spinner"></span>
          </div>
        ) : safeTestCases.length === 0 ? (
          <p className="text-gray-600 text-center py-8">No test cases generated yet</p>
        ) : (
          <>
            <TestCaseTable
              testCases={safeTestCases}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onToggleSelectAll={handleToggleSelectAll}
              onView={handleViewTestCase}
              onIngestRow={handleIngestRow}
            />

            
            {/* Feedback Section */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-gray-900 mb-2">📝 Share Your Feedback</h3>
              <p className="text-sm text-gray-700 mb-3">
                Help us improve test case generation with your feedback
              </p>
              <button
                onClick={() => setFeedbackModal({ open: true, testCaseId: safeTestCases[0]?.id })}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                ✍️ Provide Feedback
              </button>
            </div>
          </>
        )}
      </div>

      {/* Feedback Recorder Modal */}
      {feedbackModal.open && (
        <FeedbackRecorder
          storyId={storyId}
          testCaseId={feedbackModal.testCaseId}
          onClose={() => setFeedbackModal({ open: false, testCaseId: null })}
          onSuccess={() => {
            console.log('Feedback recorded successfully');
          }}
        />
      )}

      {/* Generated Test Case Details Modal */}
      {selectedTestCaseDetail && (
        <TestcaseDetailsModal
          testcase={selectedTestCaseDetail}
          onClose={() => setSelectedTestCaseDetail(null)}
          isGenerated={true}
        />
      )}

      {/* Retrieved Regression Test Case Details Modal */}
      {selectedRegressionTestcase && (
        <TestcaseDetailsModal
          testcase={selectedRegressionTestcase}
          onClose={() => setSelectedRegressionTestcase(null)}
          isGenerated={false}
        />
      )}
    </div>
  );
}

export default ResultsPage;
