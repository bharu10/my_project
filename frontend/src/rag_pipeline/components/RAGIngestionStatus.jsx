/**
 * RAG Ingestion Status Component
 * Displays the status of recently ingested testcases into the RAG knowledge base
 */

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';

export const RAGIngestionStatus = ({ ingestionData, isAutomatic = true }) => {
  const { accessToken } = useAuthStore();
  const [ingestionMetrics, setIngestionMetrics] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch ingestion metrics
  useEffect(() => {
    if (isAutomatic && accessToken) {
      fetchMetrics();
    }
  }, [isAutomatic, accessToken]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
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
      console.error('Failed to fetch ingestion metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!ingestionData && !ingestionMetrics) {
    return null;
  }

  const data = ingestionData || ingestionMetrics;
  const successRate = data.ingestionSuccessRate || 0;
  const isSuccess = data.ingestedCount > 0 && data.failedCount === 0;

  return (
    <div className="space-y-4 mt-6">
      {/* Ingestion Status Card */}
      <div className={`bg-gradient-to-r ${isSuccess ? 'from-green-50 to-emerald-50' : 'from-blue-50 to-cyan-50'} border-l-4 ${isSuccess ? 'border-green-500' : 'border-blue-500'} rounded-lg p-6 shadow-md`}>
        <div className="flex items-start gap-4">
          <div className="text-4xl">
            {isSuccess ? '✅' : isAutomatic ? '⚡' : '📦'}
          </div>
          
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              {isAutomatic ? 'Automatic RAG Ingestion' : 'Manual Ingestion'}
            </h3>
            
            <p className="text-gray-700 mb-4 text-sm">
              {isAutomatic 
                ? 'Your newly generated test cases are being automatically ingested into the RAG knowledge base for future retrieval and context-aware generation.'
                : 'Your selected test cases have been ingested into the RAG knowledge base.'}
            </p>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-2xl font-bold text-blue-600">
                  {data.ingestedCount || data.totalIngested || 0}
                </div>
                <div className="text-xs text-gray-600 font-medium">Ingested</div>
              </div>

              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-2xl font-bold text-yellow-600">
                  {data.skippedCount || data.totalSkipped || 0}
                </div>
                <div className="text-xs text-gray-600 font-medium">Skipped</div>
              </div>

              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-2xl font-bold text-red-600">
                  {data.failedCount || data.totalFailed || 0}
                </div>
                <div className="text-xs text-gray-600 font-medium">Failed</div>
              </div>

              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-2xl font-bold text-green-600">
                  {successRate.toFixed(1)}%
                </div>
                <div className="text-xs text-gray-600 font-medium">Success Rate</div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-gray-700">Ingestion Progress</span>
                <span className="text-xs text-gray-600">
                  {data.ingestedCount || 0}/{data.totalTestCases || (data.ingestedCount + data.skippedCount + data.failedCount) || 0}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full ${isSuccess ? 'bg-green-500' : 'bg-blue-500'}`}
                  style={{ 
                    width: `${data.totalTestCases > 0 
                      ? ((data.ingestedCount || 0) / data.totalTestCases * 100) 
                      : 0}%` 
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Unlocked */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border-l-4 border-indigo-500 rounded-lg p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-3">✨ Features Now Available</h3>
        <div className="grid md:grid-cols-2 gap-3">
          <div className="flex items-start gap-2">
            <span className="text-green-600 font-bold text-lg">✓</span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Semantic Search</p>
              <p className="text-xs text-gray-600">Find similar test cases using vector search</p>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <span className="text-green-600 font-bold text-lg">✓</span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Context-Aware Generation</p>
              <p className="text-xs text-gray-600">Generate new cases with existing knowledge</p>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <span className="text-green-600 font-bold text-lg">✓</span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Hybrid Search</p>
              <p className="text-xs text-gray-600">Combine semantic and keyword matching</p>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <span className="text-green-600 font-bold text-lg">✓</span>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Performance Analytics</p>
              <p className="text-xs text-gray-600">Track retrieval and generation metrics</p>
            </div>
          </div>
        </div>
      </div>

      {/* Error Details */}
      {(data.failedCount || data.totalFailed) > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
          <h3 className="font-bold text-red-900 mb-2 flex items-center gap-2">
            <span>⚠️</span>
            {data.totalFailed} ingestion errors
          </h3>
          <p className="text-sm text-red-800">
            Some test cases failed to ingest. You can try to re-ingest them later or contact support if the issue persists.
          </p>
        </div>
      )}
    </div>
  );
};

export default RAGIngestionStatus;
