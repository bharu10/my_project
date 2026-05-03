// frontend/src/components/TestCaseGenerator/TestCaseTable.jsx
import React from 'react';

function TestCaseTable({ testCases, selectedIds = [], onToggleSelect, onToggleSelectAll, onDelete, onUpdate, onView, onIngestRow }) {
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
            const checkboxId = tc.id || tc.test_case_id;
            const checked = selectedIds?.includes(checkboxId);
            return (
              <tr key={checkboxId} className="border-b hover:bg-gray-50 transition">
                {onToggleSelect && (
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleSelect(checkboxId)}
                      className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                      aria-label={`Select test case ${tc.title}`}
                    />
                  </td>
                )}
                <td className="px-4 py-3 font-mono text-xs">{tc.test_case_id}</td>
                <td className="px-4 py-3 font-medium">{tc.title}</td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                    {tc.scenario_type}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`badge ${getConfidenceBadgeColor(tc.confidence_score)}`}>
                    {tc.confidence_score}% - {getConfidenceLevel(tc.confidence_score)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded font-semibold ${
                    tc.status === 'PASSED' ? 'bg-green-100 text-green-800' :
                    tc.status === 'FAILED' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {tc.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-center space-y-2">
                  {onView && (
                    <button
                      onClick={() => onView(tc)}
                      className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 font-semibold text-sm rounded transition w-full"
                    >
                      Details
                    </button>
                  )}
                  {onIngestRow && (
                    <button
                      onClick={() => onIngestRow(tc)}
                      className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 font-semibold text-sm rounded transition w-full"
                    >
                      Ingest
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
