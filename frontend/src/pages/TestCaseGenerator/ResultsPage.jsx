// frontend/src/pages/TestCaseGenerator/ResultsPage.jsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useTestCaseGeneratorStore } from '../../store/testcaseGeneratorStore';
import TestCaseTable from '../../components/TestCaseGenerator/TestCaseTable';
import { TestcaseDetailsModal } from '../../components/TestcaseDetailsModal';

function ResultsPage() {
  const { storyId } = useParams();
  const navigate = useNavigate();
  const { accessToken } = useAuthStore();
  const { testCases, currentStory, fetchTestCases, isLoading } = useTestCaseGeneratorStore();
  const [exportFormat, setExportFormat] = useState('json');
  const [exporting, setExporting] = useState(false);
  const [selectedTestCaseDetail, setSelectedTestCaseDetail] = useState(null);
  const [selectedTestCaseIds, setSelectedTestCaseIds] = useState([]);
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestMessage, setIngestMessage] = useState(null);

  useEffect(() => {
    fetchTestCases(storyId, accessToken);
  }, [storyId, accessToken, fetchTestCases]);

  useEffect(() => {
    setSelectedTestCaseIds([]);
    setIngestMessage(null);
  }, [testCases?.length]);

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

  const handleOpenInNoCodeAutomation = (testCase) => {
    navigate('/admin/automation-generator', {
      state: {
        activeTab: 'testcase',
        selectedTestCase: testCase
      }
    });
  };

  const safeTestCases = Array.isArray(testCases) ? testCases : [];
  const avgConfidence = safeTestCases.length > 0
    ? Math.round(safeTestCases.reduce((sum, tc) => sum + (tc.confidence_score || 0), 0) / safeTestCases.length)
    : 0;

  const toggleTestCaseSelection = (testCaseId) => {
    setSelectedTestCaseIds((prev) =>
      prev.includes(testCaseId)
        ? prev.filter((id) => id !== testCaseId)
        : [...prev, testCaseId]
    );
  };

  const toggleSelectAllTestCases = () => {
    setSelectedTestCaseIds((prev) =>
      prev.length === safeTestCases.length
        ? []
        : safeTestCases.map((tc) => tc.id || tc.test_case_id)
    );
  };

  const handleIngestSelected = async (selectedCases = null) => {
    const casesToIngest = selectedCases ?? safeTestCases.filter((tc) => selectedTestCaseIds.includes(tc.id || tc.test_case_id));
    if (!casesToIngest || casesToIngest.length === 0) {
      setIngestMessage('Please select at least one test case to ingest.');
      return;
    }

    setIsIngesting(true);
    setIngestMessage(null);

    try {
      const response = await fetch('http://localhost:8000/api/rag/ingest/new', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          selectedTestCases: casesToIngest,
          story: currentStory
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to ingest selected test cases');
      }

      setIngestMessage(`Ingestion completed: ${data.data.ingested} ingested, ${data.data.skipped} skipped, ${data.data.errors} errors.`);
      if (!selectedCases) {
        setSelectedTestCaseIds([]);
      }
    } catch (error) {
      console.error('Ingestion failed:', error);
      setIngestMessage(error.message || 'Ingestion failed.');
    } finally {
      setIsIngesting(false);
    }
  };

  const handleIngestRow = async (testCase) => {
    await handleIngestSelected([testCase]);
  };

  return (
    <div className="space-y-6">
      {/* Back Button and Generate More */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => navigate('/generate')}
          className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-semibold px-3 py-2 hover:bg-indigo-50 rounded-lg transition"
        >
          <span className="text-xl">←</span> Back to Test Case Generator
        </button>
        <button
          onClick={() => navigate('/generate', { state: { currentStory } })}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition"
        >
          ⚡ Generate More
        </button>
      </div>

      {/* Story Summary */}
      <div className="card">
        <h1 className="text-3xl font-bold mb-4">{currentStory?.title}</h1>
        <p className="text-gray-700 mb-4">{currentStory?.description}</p>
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

      {/* Test Cases Table */}
      <div className="card">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold">Generated Test Cases</h2>
            <p className="text-sm text-gray-600">Select rows and ingest the chosen test cases into MongoDB.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={handleIngestSelected}
              disabled={isIngesting || selectedTestCaseIds.length === 0}
              className="btn-primary px-5 py-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isIngesting ? 'Ingesting...' : 'Ingest Selected'}
            </button>
            <span className="text-sm text-gray-600">
              {selectedTestCaseIds.length > 0 ? `${selectedTestCaseIds.length} selected` : 'No test cases selected'}
            </span>
          </div>
        </div>
        {ingestMessage && (
          <div className="mb-4 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-900">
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
          <TestCaseTable
            testCases={safeTestCases}
            selectedIds={selectedTestCaseIds}
            onToggleSelect={toggleTestCaseSelection}
            onToggleSelectAll={toggleSelectAllTestCases}
            onView={handleViewTestCase}
            onIngestRow={handleIngestRow}
          />
        )}
      </div>

      {/* Test Case Details Modal */}
      {selectedTestCaseDetail && (
        <TestcaseDetailsModal
          testcase={selectedTestCaseDetail}
          onClose={() => setSelectedTestCaseDetail(null)}
          onOpenInNoCodeAutomation={handleOpenInNoCodeAutomation}
          isGenerated={true}
        />
      )}
    </div>
  );
}

export default ResultsPage;
