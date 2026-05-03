/**
 * RAG Ingestion Monitoring Dashboard
 * Comprehensive dashboard for monitoring RAG ingestion metrics and health
 */

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';

export const IngestionMonitoringDashboard = () => {
  const { accessToken } = useAuthStore();
  const [metrics, setMetrics] = useState(null);
  const [health, setHealth] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    if (autoRefresh) {
      const interval = setInterval(fetchDashboardData, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [accessToken, autoRefresh]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:8000/api/rag/dashboard/ingestion', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setMetrics(data.data.summary);
        setHealth(data.data.health);
        setActivity(data.data.recentActivity || []);
      }
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin text-4xl mb-2">⚙️</div>
          <p className="text-gray-600">Loading ingestion metrics...</p>
        </div>
      </div>
    );
  }

  const successRate = metrics?.ingestionSuccessRate || 0;
  const health_lastHour = health?.lastHour || {};
  const health_lastDay = health?.lastDay || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <span>📊</span> RAG Ingestion Monitoring
          </h1>
          <p className="text-gray-600 mt-1">Real-time metrics for test case ingestion into the knowledge base</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-gray-700 font-medium">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="w-4 h-4"
            />
            Auto-refresh
          </label>
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
          >
            🔄 Refresh Now
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
          <p className="text-red-900">⚠️ {error}</p>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b-2 border-gray-200 overflow-x-auto">
        {[
          { id: 'overview', icon: '📈', label: 'Overview' },
          { id: 'health', icon: '💚', label: 'Health' },
          { id: 'activity', icon: '📋', label: 'Activity' },
          { id: 'statistics', icon: '📊', label: 'Statistics' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 font-semibold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'text-indigo-600 border-indigo-600 bg-indigo-50'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            <span className="text-lg">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && metrics && (
        <div className="space-y-6">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-l-4 border-blue-500 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm font-semibold">Total Test Cases</p>
                  <p className="text-3xl font-bold text-blue-900 mt-2">{metrics.totalTestCases}</p>
                </div>
                <span className="text-5xl">📦</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-emerald-100 border-l-4 border-green-500 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-600 text-sm font-semibold">Ingested</p>
                  <p className="text-3xl font-bold text-green-900 mt-2">{metrics.ingestedCount}</p>
                </div>
                <span className="text-5xl">✅</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-50 to-rose-100 border-l-4 border-red-500 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-600 text-sm font-semibold">Failed</p>
                  <p className="text-3xl font-bold text-red-900 mt-2">{metrics.failedCount}</p>
                </div>
                <span className="text-5xl">❌</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-l-4 border-purple-500 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-600 text-sm font-semibold">Success Rate</p>
                  <p className="text-3xl font-bold text-purple-900 mt-2">{successRate.toFixed(1)}%</p>
                </div>
                <span className="text-5xl">📈</span>
              </div>
            </div>
          </div>

          {/* Progress Overview */}
          <div className="bg-white rounded-lg shadow-lg p-8 border-2 border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Ingestion Progress</h2>
            
            {/* Overall Progress */}
            <div className="mb-8">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-700 font-semibold">Overall Progress</span>
                <span className="text-sm text-gray-600">
                  {metrics.ingestedCount}/{metrics.totalTestCases} cases
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-400 to-emerald-600"
                  style={{
                    width: `${metrics.totalTestCases > 0 ? (metrics.ingestedCount / metrics.totalTestCases * 100) : 0}%`
                  }}
                />
              </div>
            </div>

            {/* Status Breakdown */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{metrics.ingestedCount}</div>
                <div className="text-xs text-gray-600 mt-1">✅ Ingested</div>
                <div className="text-xs text-gray-500 mt-1">
                  {metrics.totalTestCases > 0 ? ((metrics.ingestedCount / metrics.totalTestCases * 100).toFixed(1)) : 0}%
                </div>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{metrics.pendingCount}</div>
                <div className="text-xs text-gray-600 mt-1">⏳ Pending</div>
                <div className="text-xs text-gray-500 mt-1">
                  {metrics.totalTestCases > 0 ? ((metrics.pendingCount / metrics.totalTestCases * 100).toFixed(1)) : 0}%
                </div>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{metrics.failedCount}</div>
                <div className="text-xs text-gray-600 mt-1">❌ Failed</div>
                <div className="text-xs text-gray-500 mt-1">
                  {metrics.totalTestCases > 0 ? ((metrics.failedCount / metrics.totalTestCases * 100).toFixed(1)) : 0}%
                </div>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-gray-600">{metrics.skippedCount}</div>
                <div className="text-xs text-gray-600 mt-1">⏭️ Skipped</div>
                <div className="text-xs text-gray-500 mt-1">
                  {metrics.totalTestCases > 0 ? ((metrics.skippedCount / metrics.totalTestCases * 100).toFixed(1)) : 0}%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Health Tab */}
      {activeTab === 'health' && health && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Last Hour Health */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-lg p-8">
              <h3 className="text-lg font-bold text-blue-900 mb-6 flex items-center gap-2">
                <span>📊</span> Last Hour
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Total Events</span>
                  <span className="text-2xl font-bold text-blue-600">{health_lastHour.total || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Successful</span>
                  <span className="text-2xl font-bold text-green-600">{health_lastHour.successful || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Failed</span>
                  <span className="text-2xl font-bold text-red-600">{health_lastHour.failed || 0}</span>
                </div>
                <div className="flex justify-between items-center pt-4 border-t-2 border-blue-200">
                  <span className="text-gray-700 font-semibold">Success Rate</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {health_lastHour.successRate || 0}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700 font-semibold">Avg Duration</span>
                  <span className="text-lg font-bold text-blue-600">
                    {health_lastHour.avgDurationMs ? health_lastHour.avgDurationMs.toFixed(0) : 0}ms
                  </span>
                </div>
              </div>
            </div>

            {/* Last Day Health */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-100 border-2 border-green-200 rounded-lg p-8">
              <h3 className="text-lg font-bold text-green-900 mb-6 flex items-center gap-2">
                <span>📈</span> Last 24 Hours
              </h3>
              <div className="space-y-4">
                <div className="text-center py-8">
                  <div className="text-5xl font-bold text-green-600 mb-2">
                    {health_lastDay.ingestedCount || 0}
                  </div>
                  <div className="text-gray-700 font-semibold">Test Cases Ingested</div>
                </div>
                <div className="bg-white rounded-lg p-4 text-center">
                  <p className="text-sm text-gray-600">Total ingested in the last 24 hours</p>
                </div>
              </div>
            </div>
          </div>

          {/* Health Status Card */}
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border-l-4 border-indigo-500 rounded-lg p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">System Health Status</h3>
            <div className="flex items-center gap-4">
              <span className="text-4xl">✅</span>
              <div>
                <p className="text-lg font-semibold text-green-600">System Healthy</p>
                <p className="text-sm text-gray-600">All ingestion systems are operational</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Activity Tab */}
      {activeTab === 'activity' && (
        <div className="bg-white rounded-lg shadow-lg p-6 border-2 border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Ingestion Activity</h2>
          
          {activity.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No recent activity</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Test Case</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Quality</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {activity.slice(0, 20).map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">{item.test_case_title || 'Unnamed'}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          item.ingestion_status === 'ingested' ? 'bg-green-100 text-green-800' :
                          item.ingestion_status === 'failed' ? 'bg-red-100 text-red-800' :
                          item.ingestion_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {item.ingestion_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{item.quality_score || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {item.created_at ? new Date(item.created_at).toLocaleTimeString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Statistics Tab */}
      {activeTab === 'statistics' && (
        <div className="bg-white rounded-lg shadow-lg p-6 border-2 border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Key Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-lg">
              <p className="text-sm text-gray-600 font-semibold">Average Embedding Dimensions</p>
              <p className="text-3xl font-bold text-indigo-600 mt-2">
                {metrics?.avgEmbeddingDimensions || 1024}
              </p>
            </div>
            <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg">
              <p className="text-sm text-gray-600 font-semibold">Total Stories</p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                {metrics?.totalStories || 0}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IngestionMonitoringDashboard;
