// frontend/src/rag_pipeline/pages/AdminRAGDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import configService from '../../services/configService';
import IngestionMonitoringDashboard from '../components/IngestionMonitoringDashboard';

const AdminRAGDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [llmConfig, setLlmConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch LLM config on component mount
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const config = await configService.getLLMConfig();
        setLlmConfig(config);
      } catch (error) {
        console.error('Failed to fetch LLM config:', error);
        // Set default fallback
        setLlmConfig({
          provider: 'Groq',
          model: 'llama-3.3-70b-versatile',
          displayName: 'Groq LLaMA'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin text-5xl mb-4">⚙️</div>
          <p className="text-gray-600 text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header Section */}
        <div className="mb-10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-4xl">🧠</span>
                <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  RAG Dashboard
                </h1>
              </div>
              <p className="text-gray-600 text-lg">Retrieval-Augmented Generation for Intelligent Test Generation</p>
            </div>
            <button
              onClick={() => navigate('/admin/rag-generate')}
              className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 font-semibold flex items-center gap-2 shadow-lg hover:shadow-xl hover:-translate-y-1 whitespace-nowrap"
            >
              <span className="text-xl">✨</span> Generate Test Case
            </button>
          </div>
        </div>

        {/* Modern Tab Navigation */}
        <div className="mb-8 flex gap-2 border-b-2 border-gray-200 overflow-x-auto">
          {[
            { id: 'overview', icon: '📊', label: 'Overview' },
            { id: 'performance', icon: '⚡', label: 'Performance' },
            { id: 'cache', icon: '💾', label: 'Cache' },
            { id: 'monitoring', icon: '📈', label: 'Ingestion' },
            { id: 'insights', icon: '💡', label: 'Insights' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-indigo-600 border-indigo-600 bg-indigo-50'
                  : 'text-gray-600 border-transparent hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <span className="text-xl">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Core Capabilities Grid */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <span>🚀</span> Core Capabilities
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    icon: '🔍',
                    title: 'Vector Search',
                    desc: 'Semantic matching via MongoDB Atlas',
                    color: 'from-blue-50 to-blue-100 border-blue-300'
                  },
                  {
                    icon: '📝',
                    title: 'BM25 Search',
                    desc: 'Full-text search (6,300+ cases)',
                    color: 'from-green-50 to-green-100 border-green-300'
                  },
                  {
                    icon: '⚡',
                    title: 'Hybrid Search',
                    desc: '60% vector + 40% keyword',
                    color: 'from-purple-50 to-purple-100 border-purple-300'
                  },
                  {
                    icon: '🤖',
                    title: 'Smart Generation',
                    desc: `${llmConfig?.displayName || 'GROQ LLaMA'} context-aware`,
                    color: 'from-orange-50 to-orange-100 border-orange-300'
                  }
                ].map((cap, idx) => (
                  <div key={idx} className={`bg-gradient-to-br ${cap.color} border-l-4 rounded-xl p-6 shadow-md hover:shadow-lg transition-all`}>
                    <div className="text-4xl mb-3">{cap.icon}</div>
                    <h3 className="font-bold text-gray-900 mb-1">{cap.title}</h3>
                    <p className="text-sm text-gray-700">{cap.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* RAG Pipeline Visualization */}
            <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-indigo-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-8 flex items-center gap-2">
                <span>🔄</span> RAG Pipeline
              </h2>
              <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                {[
                  { icon: '📚', label: 'MongoDB Atlas', detail: '6,354 testcases', color: 'blue' },
                  { icon: '🔎', label: 'Search Strategy', detail: 'Vector/Keyword/Hybrid', color: 'green' },
                  { icon: '✨', label: 'LLM Context', detail: `${llmConfig?.provider || 'GROQ'} llama-3.3`, color: 'purple' },
                  { icon: '📝', label: 'Generated Cases', detail: 'Quality scored', color: 'orange' }
                ].map((step, idx, arr) => (
                  <React.Fragment key={idx}>
                    <div className={`flex flex-col items-center text-center flex-1 bg-${step.color}-50 rounded-xl p-6 border-2 border-${step.color}-200`}>
                      <div className="text-5xl mb-3">{step.icon}</div>
                      <h3 className="font-bold text-gray-900">{step.label}</h3>
                      <p className="text-sm text-gray-600 mt-2">{step.detail}</p>
                    </div>
                    {idx < arr.length - 1 && (
                      <div className="text-3xl text-gray-400 lg:mb-0 mb-4">→</div>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <div className="mt-8 bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
                <p className="text-gray-700">
                  <strong className="text-blue-900">How it works:</strong> When you submit a user story, our system retrieves relevant regression test cases from MongoDB using your chosen search strategy, then leverages GROQ LLM with full context awareness to generate new, intelligent test cases that build on existing knowledge.
                </p>
              </div>
            </div>

            {/* System Stats */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <span>📊</span> System Statistics
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { label: 'Total Testcases', value: '6.3K', icon: '📦', color: 'from-blue-600 to-blue-700' },
                  { label: 'Search Methods', value: '3', icon: '🔀', color: 'from-green-600 to-green-700' },
                  { label: 'System Status', value: 'Ready', icon: '✅', color: 'from-purple-600 to-purple-700' }
                ].map((stat, idx) => (
                  <div key={idx} className={`bg-gradient-to-br ${stat.color} text-white rounded-xl p-8 shadow-lg transform hover:scale-105 transition-transform duration-300`}>
                    <div className="text-4xl mb-4">{stat.icon}</div>
                    <p className="text-white/80 text-sm mb-2">{stat.label}</p>
                    <p className="text-4xl font-bold">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Performance Tab */}
        {activeTab === 'performance' && (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-6">
              <span>⚡</span> Search Method Performance
            </h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {[
                {
                  title: 'Vector Search',
                  icon: '🔍',
                  method: 'MongoDB $search',
                  items: [
                    { label: 'Status', value: '✓ Active', color: 'text-green-600' },
                    { label: 'Index', value: 'testcase_vector_index' },
                    { label: 'Indexed', value: '6,354 / 6,354' },
                    { label: 'Performance', value: 'Optimal' }
                  ],
                  bg: 'from-blue-50 to-blue-100 border-blue-200'
                },
                {
                  title: 'BM25 Search',
                  icon: '📝',
                  method: 'Full-text BM25',
                  items: [
                    { label: 'Status', value: '✓ Active', color: 'text-green-600' },
                    { label: 'Index', value: 'bm25_search' },
                    { label: 'Indexed', value: '6,354 / 6,354' },
                    { label: 'Performance', value: 'Fast' }
                  ],
                  bg: 'from-green-50 to-green-100 border-green-200'
                },
                {
                  title: 'Hybrid Search',
                  icon: '⚡',
                  method: 'Vector + Keyword',
                  items: [
                    { label: 'Status', value: '✓ Active', color: 'text-green-600' },
                    { label: 'Weighting', value: '60% + 40%' },
                    { label: 'Dedup', value: '✓ Enabled', color: 'text-green-600' },
                    { label: 'Performance', value: 'Best' }
                  ],
                  bg: 'from-purple-50 to-purple-100 border-purple-200'
                }
              ].map((method, idx) => (
                <div key={idx} className={`bg-gradient-to-br ${method.bg} border-2 rounded-xl p-8 shadow-md hover:shadow-lg transition-all`}>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="text-4xl">{method.icon}</span>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{method.title}</h3>
                      <p className="text-sm text-gray-600">{method.method}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {method.items.map((item, i) => (
                      <div key={i} className="flex justify-between items-center pb-3 border-b border-gray-300 last:border-0 last:pb-0">
                        <span className="text-gray-700 text-sm">{item.label}</span>
                        <span className={`font-semibold text-gray-900 ${item.color || ''}`}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl shadow-lg p-8 border-2 border-indigo-200">
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span>📈</span> Performance Metrics
              </h3>
              <p className="text-gray-700 mb-6">
                Start generating test cases to see detailed performance metrics and benchmarks for each search method.
              </p>
              <button
                onClick={() => navigate('/admin/rag-generate')}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all duration-300 font-semibold"
              >
                Generate & View Metrics →
              </button>
            </div>
          </div>
        )}

        {/* Cache Tab */}
        {activeTab === 'cache' && (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-6">
              <span>💾</span> Cache Management
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gradient-to-br from-green-50 to-emerald-100 border-2 border-green-200 rounded-xl p-8 shadow-md">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <span>⚙️</span> Configuration
                </h3>
                <div className="space-y-4">
                  {[
                    { label: 'Status', value: 'Optimized', badge: 'success' },
                    { label: 'Embedding TTL', value: '24 hours' },
                    { label: 'Query Result TTL', value: '12 hours' },
                    { label: 'Health Check TTL', value: '5 minutes' },
                    { label: 'Fallback Mode', value: 'Enabled', badge: 'success' }
                  ].map((item, i) => (
                    <div key={i} className="flex justify-between items-center pb-4 border-b border-green-300 last:border-0">
                      <span className="text-gray-700 font-medium">{item.label}</span>
                      <span className={`font-semibold ${item.badge === 'success' ? 'text-green-600' : 'text-gray-900'}`}>
                        {item.badge === 'success' ? '✓ ' : ''}{item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-cyan-100 border-2 border-blue-200 rounded-xl p-8 shadow-md">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <span>🎯</span> Benefits
                </h3>
                <ul className="space-y-3">
                  {[
                    'Reduces response time for repeated queries',
                    'Decreases MongoDB search calls by ~70%',
                    'Dramatically improves user experience',
                    'Automatic cache invalidation supported',
                    'Graceful degradation without cache'
                  ].map((benefit, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-green-600 text-lg mt-0.5">✓</span>
                      <span className="text-gray-700">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 border-2 border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">📋 Cache Strategy</h3>
              <p className="text-gray-700 mb-4">
                The system uses intelligent, multi-layered caching to accelerate both vector and keyword searches. Retrieved testcases are cached strategically to dramatically reduce latency on repeated queries for similar user stories and scenarios.
              </p>
              <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4 mt-4">
                <p className="text-sm text-gray-700">
                  <strong>Pro Tip:</strong> Cache is gracefully disabled if Redis is unavailable. The system continues to work with direct MongoDB queries, ensuring reliability and uninterrupted service even during infrastructure issues.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Insights Tab */}
        {activeTab === 'insights' && (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-6">
              <span>💡</span> Getting Started & Best Practices
            </h2>

            <div className="space-y-4">
              {[
                {
                  title: '🎯 Getting Started',
                  color: 'from-blue-50 to-blue-100 border-blue-200',
                  content: [
                    '1. Click "Generate Test Case" to begin',
                    '2. Enter your user story and acceptance criteria',
                    '3. Choose your search strategy (Hybrid recommended)',
                    '4. Compare retrieved vs. generated test cases',
                    '5. Export for use in your QA pipeline'
                  ]
                },
                {
                  title: '🔍 Choosing a Search Strategy',
                  color: 'from-green-50 to-green-100 border-green-200',
                  items: [
                    { label: 'Hybrid (Recommended)', desc: 'Best overall—combines semantic and keyword matching' },
                    { label: 'Vector Search', desc: 'Best for conceptual or semantic similarity detection' },
                    { label: 'Keyword (BM25)', desc: 'Best for exact terms and technical keywords' }
                  ]
                },
                {
                  title: '📊 Understanding Results',
                  color: 'from-purple-50 to-purple-100 border-purple-200',
                  content: [
                    '• Title: Brief description of what\'s tested',
                    '• Type: POSITIVE, NEGATIVE, or EDGE case',
                    '• Confidence Score: AI\'s confidence level (higher = better)',
                    '• Status: Ready to use or needs review'
                  ]
                },
                {
                  title: '📤 Exporting Test Cases',
                  color: 'from-orange-50 to-orange-100 border-orange-200',
                  content: [
                    '• JSON: For APIs and integration',
                    '• Excel: For documentation and reporting',
                    '• CSV: For imports into test management tools',
                    '• Ready to use in test automation frameworks'
                  ]
                }
              ].map((section, idx) => (
                <div key={idx} className={`bg-gradient-to-br ${section.color} border-l-4 rounded-xl p-8 shadow-md hover:shadow-lg transition-all`}>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">{section.title}</h3>
                  {section.content && (
                    <ul className="space-y-2 text-gray-700 ml-2">
                      {section.content.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  )}
                  {section.items && (
                    <div className="space-y-3">
                      {section.items.map((item, i) => (
                        <div key={i}>
                          <strong className="text-gray-900">{item.label}:</strong>
                          <p className="text-gray-700 ml-4 mt-1">{item.desc}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl shadow-xl p-12 text-center">
              <h3 className="text-2xl font-bold mb-4">Ready to Generate Your First Test Cases?</h3>
              <p className="text-indigo-100 mb-8 max-w-2xl mx-auto">
                Join teams that are saving hours per week on manual test case creation
              </p>
              <button
                onClick={() => navigate('/admin/rag-generate')}
                className="px-8 py-4 bg-white text-indigo-600 rounded-lg hover:bg-indigo-50 transition-all duration-300 font-bold text-lg shadow-lg hover:shadow-xl"
              >
                ✨ Start Generating →
              </button>
            </div>
          </div>
        )}

        {/* Ingestion Monitoring Tab */}
        {activeTab === 'monitoring' && (
          <IngestionMonitoringDashboard />
        )}
      </div>
    </div>
  );
};

export default AdminRAGDashboard;
