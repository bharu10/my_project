// frontend/src/components/QuickTestCaseGenerator.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTestCaseStore } from '../store/testcaseStore';
import { useRAGStore } from '../store/ragStore';
import { useAuthStore } from '../store/authStore';

export const QuickTestCaseGenerator = ({ onClose }) => {
  const navigate = useNavigate();
  const { generateTestCases, isLoading } = useTestCaseStore();
  const { setRAGEnabled, setRAGSearchMethod, ragSearchMethod, ragMaxResults, setRAGMaxResults } = useRAGStore();
  const { token } = useAuthStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    acceptanceCriteria: ['']
  });

  const [searchMethod, setSearchMethod] = useState('hybrid');
  const [maxResults, setMaxResults] = useState(5);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title.trim() || formData.title.length < 10) {
      setError('Title must be at least 10 characters');
      return;
    }
    
    if (!formData.description.trim() || formData.description.length < 50) {
      setError('Description must be at least 50 characters');
      return;
    }

    const acFiltered = formData.acceptanceCriteria.filter(ac => ac.trim() !== '');
    if (acFiltered.length === 0) {
      setError('Add at least one acceptance criteria');
      return;
    }

    try {
      // Enable RAG with selected settings
      setRAGEnabled(true);
      setRAGSearchMethod(searchMethod);
      setRAGMaxResults(maxResults);

      // Generate test cases with RAG
      const storyId = await generateTestCases(
        formData.title,
        formData.description,
        acFiltered,
        token,
        {
          enableRAG: true,
          searchMethod,
          maxResults
        }
      );

      // Navigate to results
      navigate(`/results/${storyId}`);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Generation failed');
    }
  };

  const addCriteria = () => {
    setFormData(prev => ({
      ...prev,
      acceptanceCriteria: [...prev.acceptanceCriteria, '']
    }));
  };

  const removeCriteria = (index) => {
    setFormData(prev => ({
      ...prev,
      acceptanceCriteria: prev.acceptanceCriteria.filter((_, i) => i !== index)
    }));
  };

  const updateCriteria = (index, value) => {
    const newAC = [...formData.acceptanceCriteria];
    newAC[index] = value;
    setFormData(prev => ({ ...prev, acceptanceCriteria: newAC }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-96 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-500 to-indigo-600 px-6 py-4">
          <h2 className="text-2xl font-bold text-white">🧠 Quick RAG Test Case Generation</h2>
          <p className="text-purple-100 text-sm">Generate test cases with RAG enhancement directly from dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-80">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Story Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., User Login Feature"
              minLength="10"
              maxLength="200"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              required
            />
            <p className="text-xs text-gray-500 mt-1">{formData.title.length}/200</p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe the user story..."
              minLength="50"
              maxLength="500"
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-purple-500 focus:border-purple-500 resize-none"
              required
            />
            <p className="text-xs text-gray-500 mt-1">{formData.description.length}/500</p>
          </div>

          {/* Acceptance Criteria */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Acceptance Criteria</label>
            <div className="space-y-2">
              {formData.acceptanceCriteria.map((ac, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={ac}
                    onChange={(e) => updateCriteria(idx, e.target.value)}
                    placeholder={`AC ${idx + 1}`}
                    minLength="10"
                    maxLength="200"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-purple-500 text-sm"
                  />
                  {formData.acceptanceCriteria.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCriteria(idx)}
                      className="px-2 py-1 text-red-600 hover:bg-red-50 rounded text-sm"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addCriteria}
              className="text-sm text-purple-600 hover:text-purple-700 mt-2"
            >
              + Add Criteria
            </button>
          </div>

          {/* RAG Settings */}
          <div className="bg-purple-50 p-3 rounded border border-purple-200 space-y-3">
            <p className="text-sm font-semibold text-gray-800">RAG Settings</p>
            
            <div>
              <label className="block text-sm text-gray-700 mb-1">Search Method</label>
              <select
                value={searchMethod}
                onChange={(e) => setSearchMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-purple-500"
              >
                <option value="vector">🎯 Vector Search</option>
                <option value="keyword">📚 Keyword Search</option>
                <option value="hybrid">🔀 Hybrid</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-700 mb-1">Max Results: {maxResults}</label>
              <input
                type="range"
                min="1"
                max="20"
                value={maxResults}
                onChange={(e) => setMaxResults(parseInt(e.target.value))}
                className="w-full h-2 bg-purple-200 rounded-lg"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-800 px-3 py-2 rounded text-sm">
              ⚠️ {error}
            </div>
          )}
        </form>

        <div className="bg-gray-50 px-6 py-4 flex gap-2 justify-end border-t">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-gray-700 font-medium border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium rounded-md hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="animate-spin">⏳</span> Generating...
              </>
            ) : (
              <>
                ✨ Generate with RAG
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuickTestCaseGenerator;
