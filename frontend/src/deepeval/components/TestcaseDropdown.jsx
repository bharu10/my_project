import React, { useEffect, useState } from 'react';
import deepevalService from '../services/deepevalService';
import { useDeepEvalEvaluationStore } from '../store/evaluationStore';
import MetricsDisplay from './MetricsDisplay';
import '../styles/testcaseDropdown.css';

const TestcaseDropdown = ({ testcases = [] }) => {
  const {
    currentEvaluation,
    loading,
    error,
    setCurrentEvaluation,
    setLoading,
    setError,
    clearError
  } = useDeepEvalEvaluationStore();

  const [selectedTestcase, setSelectedTestcase] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  // Reset dropdown when test cases change (new testcases loaded)
  useEffect(() => {
    if (testcases && testcases.length > 0) {
      console.log(`🔄 Test cases changed (${testcases.length} items), resetting dropdown...`);
      setSelectedTestcase(null);
    }
  }, [testcases?.length]); // Re-run when test case count changes

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => clearError(), 5000);
      return () => clearTimeout(timer);
    }
  }, [error, clearError]);

  const handleTestcaseSelect = async (testcase) => {
    setSelectedTestcase(testcase);
    setEvaluating(true);
    setLoading(true);
    clearError();
    setCurrentEvaluation(null); // Clear previous evaluation when selecting new test case

    try {
      // Map different field names from various test case sources
      const payload = {
        id: testcase.id || testcase._id,
        title: testcase.title || testcase.test_case || testcase.name || 'Test Case',
        query: testcase.query || testcase.scenario || testcase.description || '',
        answer: testcase.answer || testcase.expected_output || testcase.steps || '',
        context: testcase.context || testcase.preconditions || testcase.prerequisites || ''
      };

      // Validate required fields
      if (!payload.query && !payload.answer) {
        setError('Test case must have query and answer fields');
        setEvaluating(false);
        setLoading(false);
        return;
      }

      const response = await deepevalService.evaluateTestCase(payload);

      if (response.success) {
        setCurrentEvaluation(response.data);
        clearError(); // Clear any previous errors on success
      } else {
        setError(response.error || 'Evaluation failed');
        setCurrentEvaluation(null); // Clear evaluation on error
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Evaluation error');
      setCurrentEvaluation(null); // Clear evaluation on error
    } finally {
      setEvaluating(false);
      setLoading(false);
    }
  };

  return (
    <div className="testcase-dropdown-container">
      <div className="dropdown-wrapper">
        <label className="dropdown-label">Select Test Case</label>
        <select
          className="dropdown-select"
          onChange={(e) => {
            if (e.target.value) {
              const tc = testcases.find(t => (t.id || t._id) === e.target.value);
              if (tc) handleTestcaseSelect(tc);
            }
          }}
          disabled={evaluating}
          value={selectedTestcase?.id || selectedTestcase?._id || ''}
        >
          <option value="">-- Choose a test case --</option>
          {testcases.map(tc => (
            <option key={tc.id || tc._id} value={tc.id || tc._id}>
              {tc.title || `Test Case ${(tc.id || tc._id).substring(0, 8)}`}
            </option>
          ))}
        </select>
        {evaluating && <div className="dropdown-spinner" />}
      </div>

      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          <div style={{ flex: 1 }}>
            <strong>Error:</strong> {error}
            <button 
              onClick={() => selectedTestcase && handleTestcaseSelect(selectedTestcase)}
              className="retry-button"
              disabled={evaluating}
              title="Retry evaluation"
            >
              🔄 Retry
            </button>
          </div>
        </div>
      )}

      {!error && currentEvaluation && !loading && (
        <div className="evaluation-result">
          <h3 className="result-title">
            📊 Evaluation Results for: {currentEvaluation.test_case_title || 'Test Case'}
          </h3>
          <MetricsDisplay evaluation={currentEvaluation} />
        </div>
      )}

      {loading && (
        <div className="loading-state">
          <div className="loader" />
          <p>Evaluating test case...</p>
        </div>
      )}
    </div>
  );
};

export default TestcaseDropdown;
