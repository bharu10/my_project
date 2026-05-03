// frontend/src/pages/NoCodeAutomation/tabs/TestcaseConverterTab.jsx
import React, { useState } from 'react';
import automationService from '../../../services/automationService';

export default function TestcaseConverterTab({ language, framework, selectedTestCase, onCodeGenerated }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [executionResult, setExecutionResult] = useState(null);

  const steps = selectedTestCase?.steps || selectedTestCase?.test_steps || selectedTestCase?.testSteps || [];

  const renderStepText = (step) => {
    if (step == null) return '-';
    if (typeof step === 'string' || typeof step === 'number') return String(step);
    if (typeof step === 'object') {
      return step.description || step.action || step.text || JSON.stringify(step);
    }
    return String(step);
  };

  const generateCodeFromSelectedTestCase = async () => {
    if (!selectedTestCase) {
      throw new Error('Open a test case from the Test Case Generator first.');
    }

    const result = await automationService.generateCode(
      'testcase',
      selectedTestCase,
      language,
      framework
    );

    const savedRecording = await automationService.saveRecording({
      name: `TestCase-${selectedTestCase.test_case_id || selectedTestCase.id || 'selected'}-${language}`,
      recordingData: { testCaseId: selectedTestCase.id || selectedTestCase.test_case_id },
      generatedCode: result.code,
      language,
      framework,
      mode: 'testcase',
      metadata: {
        testCaseId: selectedTestCase.id || selectedTestCase.test_case_id,
        testCaseTitle: selectedTestCase.title,
        stepsCount: steps.length,
        generatedAt: new Date().toISOString()
      }
    });

    return {
      code: result.code,
      recordingId: savedRecording.id,
      savedRecording
    };
  };

  const handleCreateTestScript = async () => {
    setLoading(true);
    setError(null);
    setExecutionResult(null);

    try {
      const { code, recordingId } = await generateCodeFromSelectedTestCase();
      onCodeGenerated(code, recordingId, 'testcase');
    } catch (err) {
      setError(err.message || 'Failed to create test script');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAndExecute = async () => {
    setLoading(true);
    setError(null);
    setExecutionResult(null);

    try {
      const { code, recordingId } = await generateCodeFromSelectedTestCase();
      const result = await automationService.executeCode(code, language, recordingId);
      setExecutionResult(result);

      if (!result || result.status !== 'success') {
        setError(result?.error || 'Execution failed');
      }
    } catch (err) {
      setError(err.message || 'Failed to execute the generated script');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-6 border-2 border-green-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4">📋 From Test Case</h3>
        {!selectedTestCase ? (
          <div className="bg-white border border-dashed border-green-300 rounded-lg p-8 text-center text-gray-700">
            <p className="text-lg font-semibold mb-2">No test case selected</p>
            <p className="text-sm text-gray-600">
              Open a test case from the Test Case Generator and click Details, then choose "Validate in No-Code Automation".
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h4 className="text-xl font-semibold text-gray-900 mb-3">{selectedTestCase.title}</h4>
              {selectedTestCase.description && (
                <p className="text-gray-600 mb-4">{selectedTestCase.description}</p>
              )}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <h5 className="font-semibold mb-2">Metadata</h5>
                  <p className="text-sm text-gray-600">ID: {selectedTestCase.test_case_id || selectedTestCase.id}</p>
                  <p className="text-sm text-gray-600">Type: {selectedTestCase.scenario_type || selectedTestCase.type || 'N/A'}</p>
                  <p className="text-sm text-gray-600">Confidence: {selectedTestCase.confidence_score ?? selectedTestCase.confidence ?? 'N/A'}%</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <h5 className="font-semibold mb-2">Preconditions</h5>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{selectedTestCase.preconditions || selectedTestCase.precondition || 'None specified'}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-3">🚀 Test Steps</h4>
              {steps.length === 0 ? (
                <p className="text-gray-600">No steps are available for this test case.</p>
              ) : (
                <ol className="space-y-3 list-decimal list-inside text-sm text-gray-700">
                  {steps.map((step, idx) => (
                    <li key={idx} className="pl-1">
                      {renderStepText(step)}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {(selectedTestCase.expectedResult || selectedTestCase.expected_result) && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 bg-gradient-to-br from-purple-50 to-indigo-50">
                <h4 className="text-lg font-semibold text-gray-900 mb-3">🎯 Expected Result</h4>
                <p className="text-gray-700 whitespace-pre-wrap text-sm leading-relaxed">
                  {selectedTestCase.expectedResult || selectedTestCase.expected_result}
                </p>
              </div>
            )}

            <div className="flex flex-col md:flex-row gap-3">
              <button
                onClick={handleCreateTestScript}
                disabled={loading}
                className="flex-1 px-5 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition"
              >
                {loading ? '⏳ Creating Script…' : 'Create Test Script'}
              </button>
              <button
                onClick={handleGenerateAndExecute}
                disabled={loading}
                className="flex-1 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-bold rounded-lg transition"
              >
                {loading ? '⏳ Executing…' : 'Execute'}
              </button>
            </div>

            {executionResult && (
              <div className={`rounded-lg p-4 border-2 ${
                executionResult.status === 'success'
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <h4 className="font-semibold text-gray-900 mb-2">
                  {executionResult.status === 'success' ? '✅ Execution succeeded' : '❌ Execution result'}
                </h4>
                {executionResult.logs && Array.isArray(executionResult.logs) && (
                  <div className="mb-3 text-sm text-gray-700">
                    <p className="font-semibold">Output logs:</p>
                    <div className="bg-gray-900 text-green-200 p-3 rounded font-mono text-xs max-h-40 overflow-y-auto">
                      {executionResult.logs.map((log, idx) => (
                        <div key={idx}>{log}</div>
                      ))}
                    </div>
                  </div>
                )}
                {executionResult.error && (
                  <div className="text-sm text-red-700">
                    <p className="font-semibold">Error:</p>
                    <pre className="whitespace-pre-wrap bg-red-100 p-3 rounded text-xs">{executionResult.error}</pre>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                <p className="text-red-700 font-semibold">⚠️ {error}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
