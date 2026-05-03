// frontend/src/rag_pipeline/pages/GeneratorPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useTestCaseStore } from '../../store/testcaseStore';
import { useRAGStore } from '../store/ragStore';
import RAGOptions from '../../components/RAGOptions';
import RAGResults from '../../components/RAGResults';

function GeneratorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { accessToken } = useAuthStore();
  const { generateTestCases, isLoading, error } = useTestCaseStore();
  const { ragEnabled, ragSearchMethod, ragMaxResults, executeRAGQuery, resetRAG } = useRAGStore();
  const [ragContextPrepared, setRAGContextPrepared] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    acceptanceCriteria: ['']
  });

  // Pre-populate form if coming from "Generate More"
  useEffect(() => {
    if (location.state?.currentStory) {
      const story = location.state.currentStory;
      setFormData({
        title: story.title || '',
        description: story.description || '',
        acceptanceCriteria: story.acceptanceCriteria && story.acceptanceCriteria.length > 0 
          ? story.acceptanceCriteria 
          : ['']
      });
    }
  }, [location.state]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    const acFiltered = formData.acceptanceCriteria.filter(ac => ac.trim() !== '');
    
    if (acFiltered.length === 0) {
      alert('Please add at least one acceptance criteria');
      return;
    }

    try {
      // If RAG is enabled, prepare RAG context first
      if (ragEnabled) {
        const userStory = `${formData.title}. ${formData.description}. Acceptance Criteria: ${acFiltered.join('; ')}`;
        await executeRAGQuery(userStory, accessToken);
        setRAGContextPrepared(true);
      }

      // Generate test cases with RAG options
      const storyId = await generateTestCases(
        formData.title,
        formData.description,
        acFiltered,
        accessToken,
        ragEnabled ? {
          enableRAG: true,
          searchMethod: ragSearchMethod,
          maxResults: ragMaxResults
        } : undefined
      );

      // Reset RAG state before navigation
      resetRAG();
      setRAGContextPrepared(false);
      navigate(`/results/${storyId}`);
    } catch (err) {
      console.error('Generation failed:', err);
      setRAGContextPrepared(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card">
        <h1 className="text-3xl font-bold mb-6">Generate Test Cases</h1>

        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Story Title */}
          <div>
            <label className="form-label">Story Title</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., User Registration"
              value={formData.title}
              onChange={handleTitleChange}
              minLength="10"
              maxLength="200"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.title.length}/200 characters
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              placeholder="Describe the user story and expected behavior..."
              value={formData.description}
              onChange={handleDescriptionChange}
              minLength="50"
              maxLength="2000"
              rows="5"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.description.length}/2000 characters
            </p>
          </div>

          {/* RAG Options */}
          <RAGOptions disabled={isLoading} />

          {/* RAG Results Display */}
          {ragContextPrepared && <RAGResults />}

          {/* Acceptance Criteria */}
          <div>
            <label className="form-label">Acceptance Criteria</label>
            <div className="space-y-3">
              {formData.acceptanceCriteria.map((ac, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    className="form-input flex-1"
                    placeholder={`AC ${index + 1}`}
                    value={ac}
                    onChange={(e) => handleACChange(index, e.target.value)}
                    minLength="10"
                    maxLength="500"
                  />
                  {formData.acceptanceCriteria.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeACField(index)}
                      className="btn-danger px-4"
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
              className="btn-secondary mt-3"
            >
              + Add Acceptance Criteria
            </button>

            <p className="text-xs text-gray-500 mt-2">
              {formData.acceptanceCriteria.filter(ac => ac.trim() !== '').length} acceptance criteria
            </p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full text-lg py-3"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="spinner"></span>
                Generating Test Cases...
              </span>
            ) : (
              'Generate Test Cases'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default GeneratorPage;
