import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TestcaseDropdown from '../components/TestcaseDropdown';
import deepevalService from '../services/deepevalService';
import { useDeepEvalEvaluationStore } from '../store/evaluationStore';
import './evaluationPage.css';

/* Mock testcases for demo - remove after connecting RAG pipeline */
const MOCK_TESTCASES = [
  {
    id: '1',
    title: 'Python List Comprehension',
    query: 'What is a list comprehension in Python?',
    context: 'Python list comprehensions provide a concise way to create lists based on existing lists.',
    expected_output: 'A list comprehension is a compact way to process collections using square brackets with a for loop.'
  },
  {
    id: '2',
    title: 'REST API Best Practices',
    query: 'What are the best practices for designing REST APIs?',
    context: 'REST APIs should follow resource-oriented design with proper HTTP methods and status codes.',
    expected_output: 'Best practices include using proper HTTP methods, versioning, and consistent naming conventions.'
  },
  {
    id: '3',
    title: 'Database Normalization',
    query: 'Explain database normalization',
    context: 'Normalization is the process of organizing database schemas to minimize redundancy.',
    expected_output: 'Database normalization involves organizing tables and relationships to ensure data integrity and reduce duplication.'
  }
];

const EvaluationPage = () => {
  const navigate = useNavigate();
  const { summary, setSummary, reset } = useDeepEvalEvaluationStore();
  const [testcases, setTestcases] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Load recently generated test cases from localStorage or fetch from backend
  useEffect(() => {
    loadTestcases();
    loadMetricsSummary();
  }, []);

  // Refresh test cases when page becomes visible (user comes back from generating more)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('📌 Evaluation page regained focus - refreshing test cases...');
        loadTestcases();
      }
    };

    // Also refresh when window gets focus (coming back from another tab/screen)
    const handleWindowFocus = () => {
      console.log('📌 Window regained focus - refreshing test cases...');
      loadTestcases();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  // Cleanup: Clear metrics when page unmounts or user navigates away
  useEffect(() => {
    return () => {
      console.log('🧹 Cleaning up - unsetting current evaluation');
      reset();
    };
  }, [reset]);

  const loadTestcases = () => {
    try {
      // 🔴 CRITICAL: Clear old metrics when loading new test cases
      reset();
      console.log('🗑️  Cleared old evaluation metrics');

      // Try to get from sessionStorage (recently generated)
      const stored = sessionStorage.getItem('recent_testcases');
      if (stored) {
        const parsed = JSON.parse(stored);
        const tcArray = Array.isArray(parsed) ? parsed : [parsed];
        // Ensure testcases have required fields
        const enriched = tcArray.map(tc => ({
          ...tc,
          id: tc.id || tc._id || `tc-${Date.now()}`,
          title: tc.title || tc.test_case || tc.name || 'Test Case',
          query: tc.query || tc.scenario || tc.description || 'No query provided',
          answer: tc.answer || tc.expected_output || tc.steps || 'No answer provided',
          context: tc.context || tc.preconditions || tc.prerequisites || 'No context provided'
        }));
        console.log(`✅ Loaded ${enriched.length} test cases from sessionStorage`);
        setTestcases(enriched);
      } else {
        // Use mock testcases if none available - replace with RAG pipeline integration
        console.warn('⚠️  No test cases found in sessionStorage, using mock data');
        setTestcases(MOCK_TESTCASES);
      }
    } catch (error) {
      console.error('Error loading testcases:', error);
      setTestcases(MOCK_TESTCASES);
    }
  };

  const loadMetricsSummary = async () => {
    setSummaryLoading(true);
    try {
      const response = await deepevalService.getMetricsSummary();
      if (response.success) {
        setSummary(response.data);
      }
    } catch (error) {
      console.error('Error loading metrics summary:', error);
    } finally {
      setSummaryLoading(false);
    }
  };

  return (
    <div className="evaluation-page">
      <div className="page-header">
        <div className="header-nav-controls">
          <button 
            className="nav-button nav-back-button"
            onClick={() => {
              console.log('🔙 Going back - clearing evaluation metrics...');
              reset();
              navigate(-1);
            }}
            title="Go back to previous page"
          >
            ← Back
          </button>
          <div className="header-title">
            <h1>🎯 DeepEval Metrics Dashboard</h1>
            <p>Evaluate & Monitor RAG-Generated Test Cases</p>
          </div>
          <div className="header-spacer"></div>
        </div>
      </div>

      <div className="page-content">
        {/* Test Case Evaluation Section */}
        <section className="evaluation-section">
          <div className="section-header">
            <h2 className="section-title">Test Case Evaluation</h2>
            <div className="button-group">
              <button 
                className="refresh-button"
                onClick={() => loadTestcases()}
                title="Refresh test cases list"
              >
                🔄 Refresh
              </button>
              <button 
                className="generate-more-button"
                onClick={() => navigate('/admin/rag-generate')}
                title="Generate more test cases using RAG pipeline"
              >
                ✨ Generate More Test Cases
              </button>
            </div>
          </div>
          {testcases.length > 0 ? (
            <TestcaseDropdown testcases={testcases} />
          ) : (
            <div className="no-testcases">
              <p>📭 No test cases available</p>
              <small>Generate test cases from RAG pipeline to evaluate them</small>
              <button 
                className="generate-more-button"
                onClick={() => navigate('/admin/rag-generate')}
              >
                ✨ Generate Test Cases Now
              </button>
            </div>
          )}
        </section>

        {/* Metrics Summary Section */}
        {summary && (
          <section className="summary-section">
            <h2 className="section-title">📊 Metrics Summary</h2>
            <div className="summary-grid">
              <div className="summary-card">
                <span className="summary-label">Answer Relevancy</span>
                <span className="summary-value">
                  {(summary.avg_answer_relevancy * 100).toFixed(1)}%
                </span>
              </div>
              <div className="summary-card">
                <span className="summary-label">Bias Score</span>
                <span className="summary-value">
                  {(summary.avg_bias * 100).toFixed(1)}%
                </span>
              </div>
              <div className="summary-card">
                <span className="summary-label">Contextual Relevancy</span>
                <span className="summary-value">
                  {(summary.avg_contextual_relevancy * 100).toFixed(1)}%
                </span>
              </div>
              <div className="summary-card">
                <span className="summary-label">Faithfulness</span>
                <span className="summary-value">
                  {(summary.avg_faithfulness * 100).toFixed(1)}%
                </span>
              </div>
              <div className="summary-card">
                <span className="summary-label">Hallucination</span>
                <span className="summary-value">
                  {(summary.avg_hallucination * 100).toFixed(1)}%
                </span>
              </div>
              <div className="summary-card">
                <span className="summary-label">Pass Rate</span>
                <span className="summary-value summary-rate">
                  {summary.pass_rate}%
                </span>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default EvaluationPage;
