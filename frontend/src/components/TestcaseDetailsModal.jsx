import React from 'react';

export const TestcaseDetailsModal = ({ testcase, onClose, onOpenInNoCodeAutomation, isGenerated = false }) => {
  if (!testcase) return null;

  // Helper function to safely render values - prevents "Objects are not valid as React child" error
  const renderValue = (value) => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  // Helper to get field with multiple possible names
  const getField = (...fieldNames) => {
    for (const name of fieldNames) {
      if (testcase[name] !== null && testcase[name] !== undefined && testcase[name] !== '') {
        return testcase[name];
      }
    }
    return null;
  };

  // Helper to get array field with multiple possible names
  const getArrayField = (...fieldNames) => {
    for (const name of fieldNames) {
      const value = testcase[name];
      if (Array.isArray(value) && value.length > 0) {
        return value;
      }
    }
    return null;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 md:p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-xl md:max-w-2xl max-h-[95vh] md:max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className={`${isGenerated ? 'bg-gradient-to-r from-purple-500 to-indigo-600' : 'bg-gradient-to-r from-blue-500 to-cyan-600'} text-white p-6 flex justify-between items-start`}>
          <div className="flex-1">
            <h2 className="text-2xl font-bold mb-2">{testcase.title}</h2>
            <p className="text-sm opacity-90">{isGenerated ? '✨ Generated' : '📚 Retrieved from MongoDB'}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* ID and Metadata */}
          {(getField('id', '_id')) && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-2">📋 Metadata</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">ID:</span>
                  <span className="font-mono font-bold text-gray-900 break-all">{renderValue(getField('id', '_id'))}</span>
                </div>
                {testcase.domain && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Domain:</span>
                    <span className="font-semibold">{renderValue(testcase.domain)}</span>
                  </div>
                )}
                {getField('testLevel', 'test_level', 'level', 'testType', 'test_type', 'type') && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Test Level:</span>
                    <span className="font-semibold">{renderValue(getField('testLevel', 'test_level', 'level', 'testType', 'test_type', 'type'))}</span>
                  </div>
                )}
                {testcase.type && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Type:</span>
                    <span>
                      {testcase.type === 'POSITIVE' && (
                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">POSITIVE</span>
                      )}
                      {testcase.type === 'NEGATIVE' && (
                        <span className="inline-block px-2 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded">NEGATIVE</span>
                      )}
                      {testcase.type === 'EDGE' && (
                        <span className="inline-block px-2 py-1 bg-purple-100 text-purple-800 text-xs font-medium rounded">EDGE</span>
                      )}
                      {!['POSITIVE', 'NEGATIVE', 'EDGE'].includes(testcase.type) && renderValue(testcase.type)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          {getField('description', 'description_text', 'summary', 'desc') && (
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <h3 className="font-semibold text-gray-900 mb-2">📝 Description</h3>
              <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">{renderValue(getField('description', 'description_text', 'summary', 'desc'))}</p>
            </div>
          )}

          {/* Content (if available and different from description) */}
          {getField('content', 'body', 'instruction', 'text') && (
            <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
              <h3 className="font-semibold text-gray-900 mb-2">📄 Content</h3>
              <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">{renderValue(getField('content', 'body', 'instruction', 'text'))}</p>
            </div>
          )}

          {/* Preconditions */}
          {getField('preconditions', 'precondition', 'preCondition', 'pre_condition') && (
            <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-200">
              <h3 className="font-semibold text-gray-900 mb-2">🔧 Preconditions</h3>
              <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">{renderValue(getField('preconditions', 'precondition', 'preCondition', 'pre_condition'))}</p>
            </div>
          )}

          {/* Acceptance Criteria */}
          {getArrayField('acceptanceCriteria', 'acceptance_criteria', 'acceptanceCriterias', 'criteria') && (
            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
              <h3 className="font-semibold text-gray-900 mb-2">✅ Acceptance Criteria</h3>
              <ul className="space-y-2">
                {getArrayField('acceptanceCriteria', 'acceptance_criteria', 'acceptanceCriterias', 'criteria').map((criterion, idx) => (
                  <li key={idx} className="text-sm text-gray-700 flex gap-2">
                    <span className="text-green-600 font-bold">•</span>
                    <span>{renderValue(criterion)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Steps (if available) */}
          {getArrayField('steps', 'test_steps', 'testSteps') && (
            <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
              <h3 className="font-semibold text-gray-900 mb-2">🚀 Steps</h3>
              <ol className="space-y-2">
                {getArrayField('steps', 'test_steps', 'testSteps').map((step, idx) => {
                  const stepText = typeof step === 'object' && step !== null 
                    ? (step.action || step.step || step.description || step.text || JSON.stringify(step))
                    : step;
                  return (
                    <li key={idx} className="text-sm text-gray-700 flex gap-2">
                      <span className="font-bold text-yellow-600 min-w-fit">{idx + 1}.</span>
                      <span>{renderValue(stepText)}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Expected Result */}
          {getField('expectedResult', 'expected_result', 'expectedOutcome', 'expected_outcome', 'result') && (
            <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
              <h3 className="font-semibold text-gray-900 mb-2">🎯 Expected Result</h3>
              <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">{renderValue(getField('expectedResult', 'expected_result', 'expectedOutcome', 'expected_outcome', 'result'))}</p>
            </div>
          )}

          {/* Scores and Relevance */}
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <h3 className="font-semibold text-gray-900 mb-2">📊 Relevance & Quality</h3>
            <div className="space-y-2 text-sm">
              {getField('relevanceScore', 'relevance_score') && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Relevance Score:</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-amber-500 h-2 rounded-full"
                        style={{ width: `${Math.min(Number(getField('relevanceScore', 'relevance_score')) || 0, 100)}%` }}
                      ></div>
                    </div>
                    <span className="font-bold text-amber-700">{renderValue(getField('relevanceScore', 'relevance_score'))}%</span>
                  </div>
                </div>
              )}
              {getField('qualityScore', 'quality_score') && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Quality Score:</span>
                  <span className="font-bold text-amber-700">⭐ {renderValue(getField('qualityScore', 'quality_score'))}</span>
                </div>
              )}
              {getField('confidenceScore', 'confidence_score', 'confidence') && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Confidence:</span>
                  <span className="font-bold text-amber-700">{renderValue(getField('confidenceScore', 'confidence_score', 'confidence'))}%</span>
                </div>
              )}
              {testcase.searchMethod && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Search Method:</span>
                  <span className="font-semibold">{renderValue(testcase.searchMethod)}</span>
                </div>
              )}
              {getField('score', 'retrievalRelevanceScore', 'retrieval_relevance_score') && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Score:</span>
                  <span className="font-bold text-amber-700">{renderValue(getField('score', 'retrievalRelevanceScore', 'retrieval_relevance_score'))}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex flex-col md:flex-row justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 text-gray-900 font-semibold rounded-lg hover:bg-gray-400 transition"
          >
            Close
          </button>
          {onOpenInNoCodeAutomation && (
            <button
              onClick={() => onOpenInNoCodeAutomation(testcase)}
              className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
            >
              Validate in No-Code Automation
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestcaseDetailsModal;
