// frontend/src/pages/NoCodeAutomation/tabs/RecorderTab.jsx
import React, { useState, useRef, useEffect } from 'react';
import automationService from '../../../services/automationService';

export default function RecorderTab({ language, framework, onCodeGenerated }) {
  const [sessionId, setSessionId] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedSteps, setRecordedSteps] = useState([]);
  const [recordingName, setRecordingName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [exportFormat, setExportFormat] = useState('javascript');
  const [exportOptions, setExportOptions] = useState({});
  const pollIntervalRef = useRef(null);
  const messageTimeoutRef = useRef(null);

  // Auto-dismiss success/error messages after 5 seconds
  useEffect(() => {
    if (success || error) {
      messageTimeoutRef.current = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(messageTimeoutRef.current);
    }
  }, [success, error]);

  // Poll for updated steps while recording
  useEffect(() => {
    if (isRecording && sessionId) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const response = await fetch(
            `/api/automation/recording/steps/${sessionId}`,
            {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
              }
            }
          );
          const data = await response.json();
          if (data.success) {
            setRecordedSteps(data.data.steps || []);
          }
        } catch (err) {
          console.error('Error fetching steps:', err);
        }
      }, 3000);

      return () => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
        }
      };
    }
  }, [isRecording, sessionId]);

  const startRecording = async () => {
    try {
      if (!recordingName.trim()) {
        setError('❌ Please enter a recording name');
        return;
      }

      setLoading(true);
      setError(null);
      setSuccess(null);

      const response = await fetch('/api/automation/recording/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({})
      });

      const data = await response.json();

      if (data.success) {
        setSessionId(data.data.sessionId);
        setIsRecording(true);
        setRecordedSteps([]);
        setSuccess(`✅ Recording started! Session: ${data.data.sessionId.substring(0, 8)}...`);
        console.log('🎥 Browser window opened. Interact with it to record steps.');
      } else {
        setError(`❌ Failed to start recording: ${data.error?.message}`);
      }
    } catch (err) {
      setError(`❌ Error starting recording: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const stopRecording = async () => {
    try {
      if (!sessionId) {
        setError('❌ No active recording session');
        return;
      }

      setLoading(true);
      setError(null);

      const response = await fetch('/api/automation/recording/stop', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ sessionId })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      console.log('Stop recording response:', data);
      console.log('Response structure - success:', data.success, 'data:', data.data);

      if (data.success) {
        // Extract steps from response - data.data contains { sessionId, status, steps, totalSteps, message }
        const steps = data.data?.steps || [];
        console.log(`✅ Recording stopped. API returned ${steps.length} steps`);
        console.log('Steps details:', steps.map(s => ({ action: s.action, selector: s.selector })));
        
        // Update state: first set steps, then mark recording as stopped
        setRecordedSteps(steps);
        setIsRecording(false);
        
        if (steps.length > 0) {
          setSuccess(`✅ Recording stopped! Captured ${steps.length} step${steps.length !== 1 ? 's' : ''}.`);
        } else {
          setSuccess('✅ Recording stopped. No steps captured. You can add steps manually below.');
        }
      } else {
        console.error('Failed to stop recording:', data.error);
        setError(`❌ Failed to stop recording: ${data.error?.message}`);
        setIsRecording(false);
      }
    } catch (err) {
      console.error('Error stopping recording:', err);
      setError(`❌ Error stopping recording: ${err.message}`);
      setIsRecording(false);
    } finally {
      setLoading(false);
    }
  };

  const executeRecording = async () => {
    try {
      if (!sessionId || recordedSteps.length === 0) {
        setError('❌ No steps to execute');
        return;
      }

      setLoading(true);
      setError(null);

      // Execute each step sequentially
      console.log(`🚀 Executing ${recordedSteps.length} steps...`);
      
      const response = await fetch('/api/automation/recording/execute-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          sessionId,
          action: 'execute_all',
          steps: recordedSteps
        })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(`✅ Executed ${recordedSteps.length} steps successfully!`);
        console.log('Execution result:', data.data.result);
      } else {
        setError(`❌ Execution failed: ${data.error?.message}`);
      }
    } catch (err) {
      console.error('Error executing recording:', err);
      setError(`❌ Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addManualStep = async (action, selector, value, delay) => {
    try {
      if (!sessionId) {
        setError('❌ No active recording session');
        return;
      }

      setLoading(true);
      setError(null);

      const response = await fetch('/api/automation/recording/add-step', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          sessionId,
          action,
          selector,
          value: value || null,
          delay: delay || 0
        })
      });

      const data = await response.json();

      if (data.success) {
        setRecordedSteps(data.data.allSteps || []);
        setSuccess(`✅ Step added: ${action}`);
      } else {
        setError(`❌ Failed to add step: ${data.error?.message}`);
      }
    } catch (err) {
      setError(`❌ Error adding step: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const executeAction = async (action, selector, value, delay) => {
    try {
      if (!sessionId) {
        setError('❌ No active recording session');
        return;
      }

      setLoading(true);
      setError(null);

      const response = await fetch('/api/automation/recording/execute-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          sessionId,
          action,
          selector,
          value: value || null,
          delay: delay || 0
        })
      });

      const data = await response.json();

      if (data.success) {
        setRecordedSteps(data.data.allSteps || []);
        setSuccess(`✅ Action executed: ${data.data.result}`);
      } else {
        setError(`❌ Failed to execute action: ${data.error?.message}`);
      }
    } catch (err) {
      setError(`❌ Error executing action: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const removeStep = async (stepId) => {
    try {
      if (!sessionId) {
        setError('❌ No active recording session');
        return;
      }

      setLoading(true);
      setError(null);

      const response = await fetch('/api/automation/recording/step', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ sessionId, stepId })
      });

      const data = await response.json();

      if (data.success) {
        setRecordedSteps(data.data.allSteps || []);
        setSuccess('✅ Step removed');
      } else {
        setError(`❌ Failed to remove step: ${data.error?.message}`);
      }
    } catch (err) {
      setError(`❌ Error removing step: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateStep = async (stepId, updates) => {
    try {
      if (!sessionId) {
        setError('❌ No active recording session');
        return;
      }

      setLoading(true);
      setError(null);

      const response = await fetch('/api/automation/recording/step', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ sessionId, stepId, ...updates })
      });

      const data = await response.json();

      if (data.success) {
        setRecordedSteps(data.data.allSteps || []);
        setSuccess('✅ Step updated');
      } else {
        setError(`❌ Failed to update step: ${data.error?.message}`);
      }
    } catch (err) {
      setError(`❌ Error updating step: ${err.message}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const clearRecording = async () => {
    try {
      if (!sessionId) {
        setError('❌ No active recording session');
        return;
      }

      // Ask for confirmation
      if (!window.confirm('Are you sure you want to clear all recorded steps? This cannot be undone.')) {
        return;
      }

      setLoading(true);
      setError(null);

      const response = await fetch('/api/automation/recording/clear', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ sessionId })
      });

      const data = await response.json();

      if (data.success) {
        setRecordedSteps([]);
        setSuccess('✅ All steps cleared');
      } else {
        // If endpoint doesn't exist, just clear locally
        setRecordedSteps([]);
        setSuccess('✅ Steps cleared');
      }
    } catch (err) {
      // If API call fails, clear locally as fallback
      console.warn('Could not clear from server, clearing locally:', err);
      setRecordedSteps([]);
      setSuccess('✅ Steps cleared');
    } finally {
      setLoading(false);
    }
  };

  const validateAndGenerateCode = async () => {
    try {
      if (!recordingName.trim()) {
        setError('❌ Please enter a recording name');
        return;
      }

      // Allow code generation with 0 steps - will generate empty template
      if (recordedSteps.length === 0) {
        console.warn('⚠️ Generating code with no steps - will create empty template');
      }

      setLoading(true);
      setError(null);

      // Validate steps first
      const validateResponse = await fetch('/api/automation/recording/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ sessionId })
      });

      const validateData = await validateResponse.json();
      console.log('Validation response:', validateData);

      // Allow generation even with warnings, only fail on critical errors
      if (!validateData.success) {
        console.error('Validation failed:', validateData.error);
        setError(`❌ Validation error: ${validateData.error?.message}`);
        return;
      }

      if (validateData.data.errors && validateData.data.errors.length > 0) {
        console.error('Validation errors:', validateData.data.errors);
        setError(
          `❌ Validation failed:\n${(validateData.data.errors || []).join('\n')}`
        );
        return;
      }

      // Show warnings but continue
      if (validateData.data.warnings && validateData.data.warnings.length > 0) {
        console.warn('⚠️ Warnings:', validateData.data.warnings);
      }

      // Generate code
      const codeResponse = await fetch('/api/automation/recording/generate-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          sessionId,
          language: language || 'javascript',
          framework: framework || 'playwright',
          recordingName
        })
      });

      const codeData = await codeResponse.json();
      console.log('Code generation response:', codeData);

      if (codeData.success) {
        console.log('✅ Code generated successfully');
        setSuccess('✅ Code generated successfully!');
        onCodeGenerated(codeData.data.generatedCode, sessionId, 'recording');
      } else {
        console.error('Code generation failed:', codeData.error);
        setError(`❌ Code generation failed: ${codeData.error?.message}`);
      }
    } catch (err) {
      console.error('Error generating code:', err);
      setError(`❌ Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const executeWithHealing = async () => {
    try {
      if (!sessionId || recordedSteps.length === 0) {
        setError('❌ No steps to execute');
        return;
      }

      setIsExecuting(true);
      setError(null);
      setExecutionResult(null);

      console.log(`🚀 Executing ${recordedSteps.length} steps with AI healing...`);

      const response = await fetch('/api/automation/recording/execute-with-healing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          sessionId,
          language: language || 'javascript',
          framework: framework || 'playwright',
          maxRetries: 3
        })
      });

      const data = await response.json();

      if (data.success) {
        const result = data.data;
        setExecutionResult(result);

        if (result.success) {
          setSuccess(`✅ Execution completed successfully! (${result.attempts} attempts, ${result.healingAttempts} healings)`);
        } else {
          setError(`❌ Execution failed after ${result.attempts} attempts`);
        }

        console.log('Execution with healing result:', result);
      } else {
        setError(`❌ Execution failed: ${data.error?.message}`);
      }
    } catch (err) {
      console.error('Error executing with healing:', err);
      setError(`❌ Error: ${err.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const exportSteps = async () => {
    try {
      if (recordedSteps.length === 0) {
        setError('❌ No steps to export');
        return;
      }

      setLoading(true);
      setError(null);

      const options = {
        ...exportOptions,
        framework: framework || 'playwright',
        testName: recordingName || 'GeneratedTest',
        title: recordingName || 'Test Automation Steps',
        description: `Generated from recording session ${sessionId?.substring(0, 8)}`,
        collectionName: recordingName || 'API Tests',
        featureName: recordingName || 'Generated Feature',
        scenarioName: 'Automated Scenario'
      };

      const response = await fetch('/api/automation/recording/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          sessionId,
          format: exportFormat,
          options
        })
      });

      const data = await response.json();

      if (data.success) {
        const result = data.data;

        // Create download link
        const blob = new Blob([result.content], { type: result.mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setSuccess(`✅ Exported as ${exportFormat.toUpperCase()}: ${result.filename}`);
        console.log('Export result:', result);
      } else {
        setError(`❌ Export failed: ${data.error?.message}`);
      }
    } catch (err) {
      console.error('Error exporting:', err);
      setError(`❌ Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Recording Controls */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border-2 border-blue-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4">🎥 Browser Recording</h3>

        {/* Session ID Display */}
        {sessionId && (
          <div className="mb-4 p-3 bg-green-50 border border-green-300 rounded-lg">
            <p className="text-sm text-green-700">
              <strong>Session ID:</strong> {sessionId.substring(0, 8)}... (Active)
            </p>
          </div>
        )}

        {/* Recording Name */}
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-700 mb-2">Recording Name *</label>
          <input
            type="text"
            value={recordingName}
            onChange={(e) => setRecordingName(e.target.value)}
            placeholder="e.g., Login flow, Product checkout"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isRecording && !sessionId}
          />
          <p className="text-xs text-gray-500 mt-1">Required for code generation</p>
        </div>

        {/* Recording Status */}
        <div className="flex items-center gap-4 mb-6">
          {isRecording ? (
            <div className="flex items-center gap-2 text-red-600">
              <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse"></div>
              <span className="font-semibold">Recording in progress...</span>
            </div>
          ) : (
            <span className="text-gray-600 text-sm">Ready to start recording</span>
          )}
        </div>

        {/* Recording Buttons */}
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={startRecording}
            disabled={isRecording || loading}
            className="px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-bold rounded-lg transition"
          >
            🔴 Start Recording
          </button>
          <button
            onClick={stopRecording}
            disabled={!isRecording || loading}
            className="px-6 py-3 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white font-bold rounded-lg transition"
          >
            ⏹️ Stop Recording
          </button>
        </div>
      </div>

      {/* Quick Action Buttons */}
      {isRecording && (
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-300">
          <h4 className="font-semibold text-gray-900 mb-3">⚡ Quick Actions</h4>
          <div className="space-y-3">
            <ManualStepForm onExecute={executeAction} loading={loading} />
          </div>
        </div>
      )}

      {/* Steps Panel - Show even if empty after stopping */}
      {!isRecording && sessionId && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-900">
              📝 Recorded Steps ({recordedSteps.length})
            </h3>
            <button
              onClick={clearRecording}
              disabled={loading}
              className="text-sm text-red-600 hover:text-red-700 font-semibold disabled:text-gray-400"
            >
              Clear All
            </button>
          </div>

          {recordedSteps.length > 0 ? (
            <div className="space-y-3">
              {recordedSteps.map((step, index) => (
                <StepCard
                  key={step.id}
                  step={step}
                  index={index}
                  onUpdate={(updates) => updateStep(step.id, updates)}
                  onRemove={() => removeStep(step.id)}
                  loading={loading}
                />
              ))}
            </div>
          ) : (
            <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded">
              <p className="text-yellow-700">
                <strong>⚠️ No steps recorded yet.</strong> You can add steps manually below or record a new interaction.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Manual Step Entry - Available after recording stops */}
      {!isRecording && sessionId && (
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-300">
          <h4 className="font-semibold text-gray-900 mb-3">➕ Add Manual Steps</h4>
          <div className="space-y-3">
            <ManualStepForm onExecute={addManualStep} loading={loading} />
          </div>
        </div>
      )}

      {/* Previous Steps Panel - Keep for active recording */}
      {isRecording && recordedSteps.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-900">
              📝 Steps So Far ({recordedSteps.length})
            </h3>
            <button
              onClick={clearRecording}
              disabled={loading}
              className="text-sm text-red-600 hover:text-red-700 font-semibold disabled:text-gray-400"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-3">
            {recordedSteps.map((step, index) => (
              <StepCard
                key={step.id}
                step={step}
                index={index}
                onUpdate={(updates) => updateStep(step.id, updates)}
                onRemove={() => removeStep(step.id)}
                loading={loading}
              />
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-red-700 font-semibold whitespace-pre-wrap">⚠️ {error}</p>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
          <p className="text-green-700 font-semibold">{success}</p>
        </div>
      )}

      {/* Execution & Healing Section */}
      {!isRecording && sessionId && recordedSteps.length > 0 && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-6 border-2 border-green-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">🚀 Execute & Heal</h3>

          <div className="flex gap-3 flex-wrap mb-4">
            <button
              onClick={executeWithHealing}
              disabled={isExecuting || loading}
              className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition"
            >
              {isExecuting ? '⏳ Executing with AI Healing...' : '🧠 Execute with Healing'}
            </button>
          </div>

          {/* Execution Results */}
          {executionResult && (
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h4 className="font-semibold text-gray-900 mb-3">Execution Results</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Total Attempts:</span>
                  <span className="font-bold">{executionResult.attempts}</span>
                </div>
                <div className="flex justify-between">
                  <span>Successful Attempts:</span>
                  <span className="font-bold text-green-600">{executionResult.results.filter(r => r.success).length}</span>
                </div>
                <div className="flex justify-between">
                  <span>AI Healings Used:</span>
                  <span className="font-bold text-blue-600">{executionResult.healingAttempts}</span>
                </div>
                <div className="flex justify-between">
                  <span>Final Status:</span>
                  <span className={`font-bold ${executionResult.success ? 'text-green-600' : 'text-red-600'}`}>
                    {executionResult.success ? '✅ Success' : '❌ Failed'}
                  </span>
                </div>
              </div>

              {executionResult.results.length > 1 && (
                <div className="mt-4">
                  <h5 className="font-semibold text-gray-700 mb-2">Attempt Details:</h5>
                  <div className="space-y-1 text-sm">
                    {executionResult.results.map((result, index) => (
                      <div key={index} className="flex justify-between">
                        <span>Attempt {result.attempt}:</span>
                        <span className={result.success ? 'text-green-600' : 'text-red-600'}>
                          {result.success ? '✅ Success' : '❌ Failed'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Export Section */}
      {!isRecording && sessionId && recordedSteps.length > 0 && (
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-6 border-2 border-purple-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📤 Export Scripts</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Export Format</label>
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="javascript">JavaScript / Playwright</option>
                <option value="python">Python / Playwright</option>
                <option value="java">Java / Selenium</option>
                <option value="json">JSON</option>
                <option value="postman">Postman Collection</option>
                <option value="cucumber">Cucumber Feature</option>
                <option value="markdown">Markdown Documentation</option>
                <option value="html">HTML Report</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Test Name</label>
              <input
                type="text"
                value={exportOptions.testName || ''}
                onChange={(e) => setExportOptions({ ...exportOptions, testName: e.target.value })}
                placeholder={recordingName || "GeneratedTest"}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>

          <button
            onClick={exportSteps}
            disabled={loading}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition"
          >
            {loading ? '⏳ Exporting...' : `📤 Export as ${exportFormat.toUpperCase()}`}
          </button>
        </div>
      )}

      {/* Info */}
      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
        <p className="text-sm text-blue-700">
          <strong>💡 Tip:</strong> Click "Start Recording" to open a browser window. Interact with the page to record steps. You can also add steps manually using quick actions.
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function ManualStepForm({ onExecute, loading }) {
  const [action, setAction] = useState('click');
  const [selector, setSelector] = useState('');
  const [value, setValue] = useState('');
  const [delay, setDelay] = useState(0);

  const handleExecute = () => {
    if (!selector.trim()) {
      alert('Please enter a selector');
      return;
    }
    if (['fill', 'type', 'goto', 'press'].includes(action) && !value.trim()) {
      alert('Please enter a value for this action');
      return;
    }
    onExecute(action, selector, value, delay);
    setSelector('');
    setValue('');
  };

  return (
    <div className="grid grid-cols-5 gap-2">
      <select
        value={action}
        onChange={(e) => setAction(e.target.value)}
        disabled={loading}
        className="px-3 py-2 border border-gray-300 rounded text-sm"
      >
        <option value="click">click</option>
        <option value="fill">fill</option>
        <option value="type">type</option>
        <option value="press">press</option>
        <option value="goto">goto</option>
        <option value="waitfor">waitfor</option>
        <option value="screenshot">screenshot</option>
      </select>

      <input
        type="text"
        value={selector}
        onChange={(e) => setSelector(e.target.value)}
        placeholder="Selector"
        disabled={loading}
        className="px-3 py-2 border border-gray-300 rounded text-sm"
      />

      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Value"
        disabled={loading}
        className="px-3 py-2 border border-gray-300 rounded text-sm"
      />

      <input
        type="number"
        value={delay}
        onChange={(e) => setDelay(parseInt(e.target.value) || 0)}
        placeholder="Delay(ms)"
        disabled={loading}
        className="px-3 py-2 border border-gray-300 rounded text-sm"
      />

      <button
        onClick={handleExecute}
        disabled={loading}
        className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold rounded text-sm transition"
      >
        Execute
      </button>
    </div>
  );
}

function StepCard({ step, index, onUpdate, onRemove, loading }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    action: step.action,
    selector: step.selector,
    value: step.value,
    delay: step.delay
  });

  const handleSave = () => {
    onUpdate(editData);
    setIsEditing(false);
  };

  return (
    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
      {!isEditing ? (
        <div>
          <div className="flex justify-between items-start mb-2">
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-blue-100 rounded text-sm font-bold text-blue-800">
                Step {index + 1}
              </span>
              <span className="px-3 py-1 bg-purple-100 rounded text-sm font-bold text-purple-800">
                {step.action.toUpperCase()}
              </span>
            </div>
            <button
              onClick={() => setIsEditing(true)}
              disabled={loading}
              className="text-sm text-blue-600 hover:text-blue-700 font-semibold disabled:text-gray-400"
            >
              Edit
            </button>
          </div>
          <div className="text-sm text-gray-700 space-y-1">
            {step.selector && (
              <div>
                <strong>Selector:</strong> <code className="bg-gray-200 px-2 py-1 rounded">{step.selector}</code>
              </div>
            )}
            {step.value && (
              <div>
                <strong>Value:</strong> <code className="bg-gray-200 px-2 py-1 rounded">{step.value}</code>
              </div>
            )}
            {step.delay > 0 && (
              <div>
                <strong>Delay:</strong> {step.delay}ms
              </div>
            )}
          </div>
          {step.elementInfo && (
            <div className="mt-2 text-xs text-gray-500 bg-gray-100 p-2 rounded">
              Element: {step.elementInfo.tag} | Text: {step.elementInfo.text?.substring(0, 20)}...
            </div>
          )}
          <button
            onClick={() => onRemove()}
            disabled={loading}
            className="mt-2 px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 font-bold rounded text-sm transition disabled:bg-gray-200 disabled:text-gray-400"
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="text"
            value={editData.selector}
            onChange={(e) => setEditData({ ...editData, selector: e.target.value })}
            placeholder="Selector"
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <input
            type="text"
            value={editData.value || ''}
            onChange={(e) => setEditData({ ...editData, value: e.target.value })}
            placeholder="Value"
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <input
            type="number"
            value={editData.delay || 0}
            onChange={(e) => setEditData({ ...editData, delay: parseInt(e.target.value) || 0 })}
            placeholder="Delay (ms)"
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={loading}
              className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold rounded text-sm transition"
            >
              Save
            </button>
            <button
              onClick={() => setIsEditing(false)}
              disabled={loading}
              className="flex-1 px-3 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white font-bold rounded text-sm transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
