// frontend/src/pages/NoCodeAutomation/tabs/FeatureFileTab.jsx
import React, { useState } from 'react';
import automationService from '../../../services/automationService';

export default function FeatureFileTab({ language, framework, onCodeGenerated }) {
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [featureText, setFeatureText] = useState('');
  const [parsedTextScenarios, setParsedTextScenarios] = useState([]);
  const [selectedTextScenarios, setSelectedTextScenarios] = useState([]);
  const [parsedFeatureTitle, setParsedFeatureTitle] = useState('Feature from text');
  const [generatedCode, setGeneratedCode] = useState('');
  const [generatedCodeOrigin, setGeneratedCodeOrigin] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);

  const toggleTextScenarioSelection = (scenarioId) => {
    setSelectedTextScenarios(prev =>
      prev.includes(scenarioId)
        ? prev.filter(id => id !== scenarioId)
        : [...prev, scenarioId]
    );
  };

  const parseFeatureText = () => {
    setError(null);
    setSuccess(null);
    setExecutionResult(null);
    setGeneratedCode('');
    setGeneratedCodeOrigin(null);

    if (!featureText.trim()) {
      setError('Please paste feature text to parse');
      return;
    }

    const parsed = parseFeatureFile(featureText);
    if (!parsed.scenarios || parsed.scenarios.length === 0) {
      setError('No valid scenarios found in feature text');
      setParsedTextScenarios([]);
      setSelectedTextScenarios([]);
      return;
    }

    setParsedFeatureTitle(parsed.title || 'Feature from text');
    setParsedTextScenarios(parsed.scenarios);
    setSelectedTextScenarios(parsed.scenarios.map((scenario) => scenario.id));
    setSuccess(`Parsed ${parsed.scenarios.length} scenario${parsed.scenarios.length > 1 ? 's' : ''}`);
  };

  const generateFromFeatureText = async () => {
    try {
      if (!parsedTextScenarios.length) {
        setError('Please parse feature text first');
        return;
      }

      if (!selectedTextScenarios.length) {
        setError('Please select at least one parsed scenario');
        return;
      }

      setIsGenerating(true);
      setError(null);
      setSuccess(null);
      setExecutionResult(null);

      const selectedScenariosData = parsedTextScenarios.filter((scenario) => selectedTextScenarios.includes(scenario.id));
      const featureId = `typed-${Date.now()}`;

      const result = await automationService.generateCode('feature', {
        id: featureId,
        title: parsedFeatureTitle,
        scenarios: selectedScenariosData,
        originalFeatureText: featureText
      }, language, framework);

      if (result && result.code) {
        setGeneratedCode(result.code);
        setGeneratedCodeOrigin(featureId);
        setSuccess('✅ Code generated successfully from feature text!');
      } else {
        setError('❌ Generation failed: invalid response');
      }
    } catch (err) {
      console.error('Error generating from feature text:', err);
      setError(`❌ Error: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const executeGeneratedCode = async () => {
    try {
      if (!generatedCode) {
        setError('No generated code available to execute');
        return;
      }

      setIsExecuting(true);
      setError(null);
      setSuccess(null);

      const result = await automationService.executeCode(generatedCode, language);
      setExecutionResult(result);

      if (result.status === 'success') {
        setSuccess('✅ Execution completed successfully');
      } else {
        setError(`❌ Execution failed: ${result.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Error executing generated code:', err);
      setError(`❌ Execution error: ${err.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const parseFeatureFile = (content) => {
    const scenarios = [];
    const lines = content.split('\n');
    let currentScenario = null;
    let scenarioSteps = [];
    let featureTitle = 'Feature from text';

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed.startsWith('Feature:')) {
        featureTitle = trimmed.replace(/^Feature:/, '').trim() || featureTitle;
        continue;
      }

      if (trimmed.startsWith('Scenario:') || trimmed.startsWith('Scenario Outline:')) {
        if (currentScenario) {
          scenarios.push({ ...currentScenario, steps: scenarioSteps });
        }
        currentScenario = {
          id: scenarios.length + 1,
          title: trimmed.replace(/^(Scenario:|Scenario Outline:)/, '').trim(),
          type: trimmed.startsWith('Scenario Outline:') ? 'outline' : 'normal'
        };
        scenarioSteps = [];
      } else if (currentScenario && (trimmed.startsWith('Given') || trimmed.startsWith('When') || trimmed.startsWith('Then') || trimmed.startsWith('And') || trimmed.startsWith('*'))) {
        scenarioSteps.push({
          keyword: trimmed.split(' ')[0],
          text: trimmed.substring(trimmed.indexOf(' ') + 1).trim()
        });
      }
    }

    if (currentScenario) {
      scenarios.push({ ...currentScenario, steps: scenarioSteps });
    }

    return { title: featureTitle, scenarios };
  };

  return (
    <div className="space-y-6">
      {/* Feature Text Input */}
      <div className="bg-white rounded-lg p-6 border-2 border-purple-200">
        <h3 className="text-lg font-bold text-gray-900 mb-4">📄 Paste Feature Text</h3>
        <p className="text-sm text-gray-600 mb-4">
          Enter your Gherkin feature text directly and generate executable script without needing a stored feature file.
        </p>

        <textarea
          value={featureText}
          onChange={(event) => setFeatureText(event.target.value)}
          placeholder={`Feature: Billing\n\n  Scenario: Bill a pending record\n    Given a pending billing record exists\n    When the user selects the record and clicks 'Bill'\n    Then the record status becomes 'Billed'`}
          rows={10}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm text-gray-700"
        />

        <div className="flex flex-col md:flex-row gap-3 mt-4">
          <button
            onClick={parseFeatureText}
            disabled={isGenerating}
            className="flex-1 px-5 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition"
          >
            {isGenerating ? '⏳ Parsing...' : 'Parse Feature Text'}
          </button>
          <button
            onClick={generateFromFeatureText}
            disabled={isGenerating || parsedTextScenarios.length === 0}
            className="flex-1 px-5 py-3 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition"
          >
            {isGenerating ? '⏳ Generating...' : 'Generate Script'}
          </button>
        </div>

        {parsedTextScenarios.length > 0 && (
          <div className="mt-6 bg-gray-50 rounded-lg border border-gray-200 p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Parsed Scenarios</h4>
            <div className="grid gap-3">
              {parsedTextScenarios.map((scenario) => (
                <label
                  key={scenario.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border ${selectedTextScenarios.includes(scenario.id) ? 'border-purple-500 bg-purple-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedTextScenarios.includes(scenario.id)}
                    onChange={() => toggleTextScenarioSelection(scenario.id)}
                    className="mt-1 w-4 h-4 text-purple-600"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">{scenario.title}</p>
                    <p className="text-xs text-gray-600 mt-1">{scenario.type === 'outline' ? 'Scenario Outline' : 'Scenario'} • {scenario.steps?.length || 0} steps</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {generatedCode && (
          <div className="mt-6 bg-purple-50 rounded-lg border border-purple-200 p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Generated Script Actions</h4>
            <div className="flex flex-col md:flex-row gap-3">
              <button
                onClick={() => onCodeGenerated(generatedCode, generatedCodeOrigin, 'feature')}
                className="flex-1 px-5 py-3 bg-white border border-purple-500 text-purple-700 font-bold rounded-lg hover:bg-purple-50 transition"
              >
                Open in Code Editor
              </button>
              <button
                onClick={executeGeneratedCode}
                disabled={isExecuting}
                className="flex-1 px-5 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-bold rounded-lg transition"
              >
                {isExecuting ? '⏳ Executing...' : 'Execute'}
              </button>
            </div>
          </div>
        )}

        {executionResult && (
          <div className={`mt-4 rounded-lg p-4 border-2 ${executionResult.status === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <p className="font-semibold text-gray-900 mb-2">Execution Result</p>
            <p className="text-sm text-gray-700">Status: {executionResult.status}</p>
            {executionResult.error && <pre className="mt-2 text-xs text-red-700 whitespace-pre-wrap">{executionResult.error}</pre>}
          </div>
        )}
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <p className="text-red-700 font-semibold">{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded">
          <p className="text-green-700 font-semibold">{success}</p>
        </div>
      )}

      {/* Info */}
      <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded">
        <p className="text-sm text-purple-700">
          <strong>💡 Tip:</strong> Convert your Gherkin feature files into executable automation scripts. Select multiple scenarios to generate combined test suites with proper BDD structure.
        </p>
      </div>
    </div>
  );
}