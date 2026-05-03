// frontend/src/components/TestCaseTable.jsx
import React from 'react';

function TestCaseTable({ testCases, selectedIds = [], onToggleSelect, onToggleSelectAll, onView, onUpdate, onIngestRow }) {
  const isAllSelected = testCases?.length > 0 && selectedIds?.length === testCases.length;
  const getConfidenceBadgeColor = (score) => {
    if (score >= 80) return 'badge-success';
    if (score >= 60) return 'badge-warning';
    return 'badge-danger';
  };

  const getConfidenceLevel = (score) => {
    if (score >= 80) return 'VERY HIGH';
    if (score >= 60) return 'HIGH';
    if (score >= 40) return 'MEDIUM';
    return 'LOW';
  };

  const getTestCaseId = (tc) => tc.id || tc._id || '';
  const getTestCaseTitle = (tc) => tc.title || tc.name || 'Untitled';
  const getConfidenceScore = (tc) => tc.confidence_score || tc.confidenceScore || 0;
  const getScenarioType = (tc) => tc.scenario_type || tc.scenarioType || tc.type || 'UNKNOWN';
  const getStatus = (tc) => tc.status || tc.execution_status || 'PENDING';

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-gray-900">
        <thead className="bg-gray-100 border-b-2 border-gray-300">
          <tr>
            {onToggleSelectAll && (
              <th className="px-4 py-3 font-semibold text-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={onToggleSelectAll}
                  className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                  aria-label="Select all test cases"
                />
              </th>
            )}
            <th className="px-4 py-3 font-semibold">ID</th>
            <th className="px-4 py-3 font-semibold">Title</th>
            <th className="px-4 py-3 font-semibold">Type</th>
            <th className="px-4 py-3 font-semibold">Confidence</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {testCases?.map((tc) => {
            const rowId = getTestCaseId(tc);
            const checked = selectedIds?.includes(rowId);
            return (
              <tr key={rowId} className="border-b hover:bg-gray-50 transition">
                {onToggleSelect && (
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleSelect(rowId)}
                      className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                      aria-label={`Select test case ${getTestCaseTitle(tc)}`}
                    />
                  </td>
                )}
                <td className="px-4 py-3 font-mono text-xs">{rowId.substring(0, 8)}</td>
                <td className="px-4 py-3 font-medium">{getTestCaseTitle(tc)}</td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                    {getScenarioType(tc)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`badge ${getConfidenceBadgeColor(getConfidenceScore(tc))}`}>
                    {getConfidenceScore(tc)}% - {getConfidenceLevel(getConfidenceScore(tc))}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded font-semibold ${
                    getStatus(tc) === 'PASSED' ? 'bg-green-100 text-green-800' :
                    getStatus(tc) === 'FAILED' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {getStatus(tc)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center space-y-2">
                  <button
                    onClick={() => onView && onView(tc)}
                    className="text-indigo-600 hover:text-indigo-800 font-semibold text-sm px-2 py-1 hover:bg-indigo-50 rounded transition w-full"
                  >
                    👁️ View
                  </button>
                  {onIngestRow && (
                    <button
                      onClick={() => onIngestRow(tc)}
                      className="text-emerald-600 hover:text-emerald-800 font-semibold text-sm px-2 py-1 hover:bg-emerald-50 rounded transition w-full"
                    >
                      ➕ Ingest
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default TestCaseTable;
