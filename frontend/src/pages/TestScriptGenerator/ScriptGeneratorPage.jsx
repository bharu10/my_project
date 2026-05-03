// frontend/src/pages/TestScriptGenerator/ScriptGeneratorPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTestScriptGeneratorStore } from '../../store/testscriptGeneratorStore';
import { useAuthStore } from '../../store/authStore';
import FormCard from '../../components/FormCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const ScriptGeneratorPage = () => {
  const navigate = useNavigate();
  const { accessToken } = useAuthStore();
  const { generateScripts, isLoading, error, clearError } = useTestScriptGeneratorStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    acceptanceCriteria: [''],
    framework: 'cypress',
    language: 'javascript'
  });

  const frameworkOptions = {
    cypress: ['javascript', 'typescript'],
    playwright: ['javascript', 'typescript', 'python', 'java', 'csharp', 'go'],
    selenium: ['javascript', 'typescript', 'python', 'java', 'csharp', 'ruby', 'go'],
    pytest: ['python']
  };

  const availableLanguages = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'csharp', label: 'C#' },
    { value: 'ruby', label: 'Ruby' },
    { value: 'go', label: 'Go' }
  ];

  const getSupportedLanguages = (framework) => {
    return frameworkOptions[framework] || ['javascript'];
  };

  const handleTitleChange = (e) => {
    setFormData(prev => ({ ...prev, title: e.target.value }));
  };

  const handleDescriptionChange = (e) => {
    setFormData(prev => ({ ...prev, description: e.target.value }));
  };

  const handleACChange = (index, value) => {
    const newAC = [...formData.acceptanceCriteria];
    newAC[index] = value;
    setFormData(prev => ({ ...prev, acceptanceCriteria: newAC }));
  };

  const addACField = () => {
    setFormData(prev => ({
      ...prev,
      acceptanceCriteria: [...prev.acceptanceCriteria, '']
    }));
  };

  const removeACField = (index) => {
    setFormData(prev => ({
      ...prev,
      acceptanceCriteria: prev.acceptanceCriteria.filter((_, i) => i !== index)
    }));
  };

  const handleFrameworkChange = (e) => {
    const framework = e.target.value;
    const supportedLangs = getSupportedLanguages(framework);
    const newLanguage = supportedLangs[0];
    setFormData(prev => ({ ...prev, framework, language: newLanguage }));
  };

  const handleLanguageChange = (e) => {
    setFormData(prev => ({ ...prev, language: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const filteredAC = formData.acceptanceCriteria.filter(ac => ac.trim().length > 0);
      const storyId = await generateScripts(
        formData.title,
        formData.description,
        filteredAC,
        accessToken,
        { framework: formData.framework, language: formData.language }
      );
      navigate(`/scripts/${storyId}`);
    } catch (err) {
      console.error('Generation failed:', err);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Test Script Generator</h1>
          <p className="text-gray-600">Generate automated test scripts from user stories</p>
        </div>

        <FormCard title="Create Test Scripts">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex justify-between items-center">
              <span>{error}</span>
              <button onClick={clearError} className="text-sm font-semibold hover:underline">Dismiss</button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Story Title */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Story Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={handleTitleChange}
                placeholder="e.g., User Login Feature"
                minLength={5}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
              <div className="mt-1 text-xs text-gray-500">
                {formData.title.length}/100
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Story Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.description}
                onChange={handleDescriptionChange}
                placeholder="Describe the user story in detail..."
                minLength={20}
                required
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
              />
              <div className="mt-1 text-xs text-gray-500">
                {formData.description.length}/1000
              </div>
            </div>

            {/* Framework Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Test Framework <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.framework}
                  onChange={handleFrameworkChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                >
                  <option value="cypress">Cypress</option>
                  <option value="playwright">Playwright</option>
                  <option value="selenium">Selenium</option>
                  <option value="pytest">Pytest</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Language <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.language}
                  onChange={handleLanguageChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                >
                  {getSupportedLanguages(formData.framework).map(lang => {
                    const langLabel = availableLanguages.find(l => l.value === lang)?.label || lang;
                    return (
                      <option key={lang} value={lang}>
                        {langLabel}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Acceptance Criteria */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Acceptance Criteria <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2">
                {formData.acceptanceCriteria.map((criterion, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      value={criterion}
                      onChange={(e) => handleACChange(idx, e.target.value)}
                      placeholder={`Acceptance criteria ${idx + 1}`}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                    {formData.acceptanceCriteria.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeACField(idx)}
                        className="px-3 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition font-medium"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addACField}
                className="mt-2 px-4 py-2 text-sm font-semibold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition"
              >
                + Add Criterion
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {isLoading ? 'Generating...' : 'Generate Scripts'}
            </button>
          </form>
        </FormCard>
      </div>
    </div>
  );
};

export default ScriptGeneratorPage;
