// frontend/src/pages/NoCodeAutomation/GeneratorPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import RecorderTab from './tabs/RecorderTab';
import TestcaseConverterTab from './tabs/TestcaseConverterTab';
import FeatureFileTab from './tabs/FeatureFileTab';
import ManualStepsTab from './tabs/ManualStepsTab';
import './styles/NoCodeAutomation.css';

export default function GeneratorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state || {};
  const [activeTab, setActiveTab] = useState(locationState.activeTab || 'recording');
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [selectedFramework, setSelectedFramework] = useState('playwright');
  const [selectedTestCase, setSelectedTestCase] = useState(locationState.selectedTestCase || null);

  useEffect(() => {
    if (locationState.activeTab) {
      setActiveTab(locationState.activeTab);
    }
    if (locationState.selectedTestCase) {
      setSelectedTestCase(locationState.selectedTestCase);
      setActiveTab('testcase');
    }
  }, [locationState.activeTab, locationState.selectedTestCase]);

  const frameworks = {
    javascript: ['playwright', 'cypress'],
    python: ['playwright', 'pytest'],
    java: ['selenium']
  };

  const handleCodeGenerated = (generatedCode, recordingId, mode) => {
    // Navigate to code editor with generated code
    navigate('/admin/automation/editor', {
      state: {
        generatedCode,
        recordingId,
        mode,
        language: selectedLanguage,
        framework: selectedFramework
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">🎬 No-Code Automation</h1>
          <p className="text-gray-600 mt-1">Record UI interactions, convert test cases, or write manual steps → Generate executable code</p>
        </div>
      </div>

      {/* Configuration Panel */}
      <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
        <h2 className="text-xl font-bold text-gray-900 mb-4">⚙️ Configuration</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Language Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Programming Language</label>
            <select
              value={selectedLanguage}
              onChange={(e) => {
                setSelectedLanguage(e.target.value);
                setSelectedFramework(frameworks[e.target.value]?.[0] || 'playwright');
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="javascript">JavaScript / TypeScript</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">Choose the language for generated code</p>
          </div>

          {/* Framework Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Testing Framework</label>
            <select
              value={selectedFramework}
              onChange={(e) => setSelectedFramework(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {frameworks[selectedLanguage]?.map(fw => (
                <option key={fw} value={fw}>
                  {fw.charAt(0).toUpperCase() + fw.slice(1)}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">Testing framework for automation code</p>
          </div>
        </div>
      </div>

      {/* Generation Mode Tabs */}
      <div className="bg-white rounded-lg shadow border-2 border-gray-200">
        {/* Tab Headers */}
        <div className="flex border-b-2 border-gray-200">
          <button
            onClick={() => setActiveTab('recording')}
            className={`px-6 py-4 font-semibold transition border-b-2 ${
              activeTab === 'recording'
                ? 'text-blue-600 border-blue-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            🎥 Visual Recording
          </button>
          <button
            onClick={() => setActiveTab('testcase')}
            className={`px-6 py-4 font-semibold transition border-b-2 ${
              activeTab === 'testcase'
                ? 'text-green-600 border-green-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            📋 From Test Case
          </button>
          <button
            onClick={() => setActiveTab('feature')}
            className={`px-6 py-4 font-semibold transition border-b-2 ${
              activeTab === 'feature'
                ? 'text-purple-600 border-purple-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            📄 From Feature File
          </button>
          <button
            onClick={() => setActiveTab('manual')}
            className={`px-6 py-4 font-semibold transition border-b-2 ${
              activeTab === 'manual'
                ? 'text-orange-600 border-orange-600'
                : 'text-gray-600 border-transparent hover:text-gray-900'
            }`}
          >
            ✍️ Manual Steps
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'recording' && (
            <RecorderTab
              language={selectedLanguage}
              framework={selectedFramework}
              onCodeGenerated={handleCodeGenerated}
            />
          )}
          {activeTab === 'testcase' && (
            <TestcaseConverterTab
              language={selectedLanguage}
              framework={selectedFramework}
              selectedTestCase={selectedTestCase}
              onCodeGenerated={handleCodeGenerated}
            />
          )}
          {activeTab === 'feature' && (
            <FeatureFileTab
              language={selectedLanguage}
              framework={selectedFramework}
              onCodeGenerated={handleCodeGenerated}
            />
          )}
          {activeTab === 'manual' && (
            <ManualStepsTab
              language={selectedLanguage}
              framework={selectedFramework}
              onCodeGenerated={handleCodeGenerated}
            />
          )}
        </div>
      </div>

      {/* Info Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 rounded-lg p-6 border-l-4 border-blue-500">
          <div className="text-3xl mb-2">🎥</div>
          <h3 className="font-bold text-gray-900 mb-2">Visual Recording</h3>
          <p className="text-sm text-gray-600">
            Click the record button, interact with your app, and let AI convert your actions into test automation code.
          </p>
        </div>
        <div className="bg-green-50 rounded-lg p-6 border-l-4 border-green-500">
          <div className="text-3xl mb-2">📋</div>
          <h3 className="font-bold text-gray-900 mb-2">From Test Cases</h3>
          <p className="text-sm text-gray-600">
            Select existing test cases and generate executable automation scripts in your chosen language and framework.
          </p>
        </div>
        <div className="bg-purple-50 rounded-lg p-6 border-l-4 border-purple-500">
          <div className="text-3xl mb-2">✍️</div>
          <h3 className="font-bold text-gray-900 mb-2">Manual Steps</h3>
          <p className="text-sm text-gray-600">
            Write steps in JSON format and generate test automation code with automatic error fixing via MCP Healer.
          </p>
        </div>
      </div>
    </div>
  );
}
