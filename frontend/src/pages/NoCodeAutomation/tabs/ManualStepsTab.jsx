// frontend/src/pages/NoCodeAutomation/tabs/ManualStepsTab.jsx
import React, { useState } from 'react';
import automationService from '../../../services/automationService';

export default function ManualStepsTab({ language, framework, onCodeGenerated }) {
  const [steps, setSteps] = useState([]);
  const [stepInput, setStepInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [jsonInput, setJsonInput] = useState(false);

  const addStepFromInput = () => {
    if (!stepInput.trim()) return;

    try {
      let newStep;
      if (jsonInput) {
        newStep = JSON.parse(stepInput);
      } else {
        // Parse natural language input
        newStep = parseNaturalLanguageStep(stepInput);
      }

      setSteps([...steps, newStep]);
      setStepInput('');
      setError(null);
    } catch (err) {
      setError(`Invalid step format: ${err.message}`);
    }
  };

  const parseNaturalLanguageStep = (input) => {
    const clickMatch = input.match(/click\s+(?:on\s+)?['"]?([^'"]+)['"]?/i);
    const fillMatch = input.match(/fill\s+['"]?([^'"]+)['"]?\s+(?:with|to)\s+['"]?([^'"]+)['"]?/i);
    const typeMatch = input.match(/type\s+['"]?([^'"]+)['"]?/i);
    const pressMatch = input.match(/press\s+(?:key\s+)?['"]?([^'"]+)['"]?/i);
    const gotoMatch = input.match(/(?:go\s+to|navigate\s+to|visit)\s+['"]?([^'"]+)['"]?/i);

    if (clickMatch) {
      return { action: 'click', selector: clickMatch[1], delay: 0 };
    } else if (fillMatch) {
      return { action: 'fill', selector: fillMatch[1], value: fillMatch[2], delay: 0 };
    } else if (typeMatch) {
      return { action: 'type', selector: typeMatch[1], text: typeMatch[1], delay: 0 };
    } else if (pressMatch) {
      return { action: 'press', selector: 'document', value: pressMatch[1], delay: 0 };
    } else if (gotoMatch) {
      return { action: 'goto', value: gotoMatch[1], delay: 0 };
    }

    throw new Error('Could not parse step. Use JSON format or natural language like "click on #loginBtn"');
  };

  const updateStep = (index, field, value) => {
    const updated = [...steps];
    updated[index] = { ...updated[index], [field]: value };
    setSteps(updated);
  };

  const removeStep = (index) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  const generateCodeFromSteps = async () => {
    setLoading(true);
    setError(null);

    // Allow generation with 0 steps - will generate empty template
    if (steps.length === 0) {
      console.warn('⚠️ Generating code with no steps - will create empty template');
    }

    try {
      const result = await automationService.generateCode(
        'manual_steps',
        steps,
        language,
        framework
      );

      // Save recording
      const savedRecording = await automationService.saveRecording({
        name: `ManualSteps-${steps.length}-${language}`,
        recordingData: { steps },
        generatedCode: result.code,
        language,
        framework,
        mode: 'manual_steps',
        metadata: { stepCount: steps.length }
      });

      onCodeGenerated(result.code, savedRecording.id, 'manual_steps');
    } catch (err) {
      setError(err.message || 'Failed to generate code from steps');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Mode Toggle */}
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6 border-2 border-purple-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4">✍️ Define Test Steps</h3>

        <div className="flex gap-4 mb-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={!jsonInput}
              onChange={() => setJsonInput(false)}
              className="w-4 h-4"
            />
            <span className="font-semibold text-gray-700">Natural Language</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              checked={jsonInput}
              onChange={() => setJsonInput(true)}
              className="w-4 h-4"
            />
            <span className="font-semibold text-gray-700">JSON Format</span>
          </label>
        </div>

        {/* Input Area */}
        <div className="mb-4">
          {jsonInput ? (
            <>
              <label className="block text-sm font-semibold text-gray-700 mb-2">JSON Step Object</label>
              <textarea
                value={stepInput}
                onChange={(e) => setStepInput(e.target.value)}
                placeholder={`{
  "action": "click",
  "selector": "#loginBtn",
  "delay": 0
}`}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-mono text-sm"
                rows="4"
              />
              <p className="text-xs text-gray-500 mt-2">
                Actions: click, fill, type, press, goto, waitFor, screenshot
              </p>
            </>
          ) : (
            <>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Step Description</label>
              <input
                type="text"
                value={stepInput}
                onChange={(e) => setStepInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addStepFromInput()}
                placeholder="e.g., click on #loginBtn, fill #email with user@test.com, goto https://example.com"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-gray-500 mt-2">
                Examples: "click on button", "fill #email with user@test.com", "press Enter"
              </p>
            </>
          )}
        </div>

        {/* Add Button */}
        <button
          onClick={addStepFromInput}
          disabled={!stepInput.trim()}
          className="px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-bold rounded-lg transition"
        >
          ➕ Add Step
        </button>
      </div>

      {/* Added Steps */}
      {steps.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-900">📝 Test Steps ({steps.length})</h3>
            <button
              onClick={() => setSteps([])}
              className="text-sm text-red-600 hover:text-red-700 font-semibold"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-3">
            {steps.map((step, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="grid grid-cols-5 gap-3">
                  {/* Step Number */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Step</label>
                    <div className="px-3 py-2 bg-purple-100 rounded text-center font-bold text-purple-800">
                      {index + 1}
                    </div>
                  </div>

                  {/* Action */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Action</label>
                    <select
                      value={step.action}
                      onChange={(e) => updateStep(index, 'action', e.target.value)}
                      className="w-full px-2 py-2 border border-gray-300 rounded text-sm"
                    >
                      <option value="click">click</option>
                      <option value="fill">fill</option>
                      <option value="type">type</option>
                      <option value="press">press</option>
                      <option value="goto">goto</option>
                      <option value="waitFor">waitFor</option>
                      <option value="screenshot">screenshot</option>
                    </select>
                  </div>

                  {/* Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Selector</label>
                    <input
                      type="text"
                      value={step.selector || ''}
                      onChange={(e) => updateStep(index, 'selector', e.target.value)}
                      placeholder="CSS selector"
                      className="w-full px-2 py-2 border border-gray-300 rounded text-sm"
                    />
                  </div>

                  {/* Value */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Value</label>
                    <input
                      type="text"
                      value={step.value || ''}
                      onChange={(e) => updateStep(index, 'value', e.target.value)}
                      placeholder="Input value"
                      className="w-full px-2 py-2 border border-gray-300 rounded text-sm"
                    />
                  </div>

                  {/* Delete */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">&nbsp;</label>
                    <button
                      onClick={() => removeStep(index)}
                      className="w-full px-2 py-2 bg-red-100 hover:bg-red-200 text-red-700 font-bold rounded text-sm transition"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-red-700 font-semibold">⚠️ {error}</p>
        </div>
      )}

      {/* Generate Button */}
      <div className="flex gap-3">
        <button
          onClick={generateCodeFromSteps}
          disabled={loading || steps.length === 0}
          className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition"
        >
          {loading ? '⏳ Generating Code...' : `🚀 Generate Code (${steps.length})`}
        </button>
      </div>

      {/* Info */}
      <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded">
        <p className="text-sm text-purple-700 mb-3">
          <strong>💡 Natural Language Examples:</strong>
        </p>
        <ul className="text-xs text-purple-700 space-y-1 list-disc list-inside">
          <li>click on #loginBtn</li>
          <li>fill #email with user@test.com</li>
          <li>type password123 in #password</li>
          <li>press Enter</li>
          <li>goto https://example.com</li>
          <li>waitFor .success-message</li>
        </ul>
      </div>
    </div>
  );
}
