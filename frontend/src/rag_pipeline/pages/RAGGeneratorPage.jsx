import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTestCaseStore } from '../../store/testcaseStore';
import { useRAGStore } from '../store/ragStore';
import { useAuthStore } from '../../store/authStore';
import { RegressionTestcasesPanel } from '../../components/RegressionTestcasesPanel';
import { useRAG } from '../hooks/useRAG';
import configService from '../../services/configService';
import '../styles/ragGeneratorStyles.css';

export const RAGGeneratorPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { generateTestCases, isLoading } = useTestCaseStore();
  const { setRAGEnabled, setRAGSearchMethod, fetchRegressionTestcases, regressionTestcases } = useRAGStore();
  const { accessToken } = useAuthStore();
  const rag = useRAG();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    acceptanceCriteria: ['', '', '']
  });
  const [searchMethod, setSearchMethod] = useState('hybrid');
  const [regressionRetrievalCount, setRegressionRetrievalCount] = useState(5);
  const [generationCount, setGenerationCount] = useState(5);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [expandRegressionResults, setExpandRegressionResults] = useState(false);
  const [hasRetrieved, setHasRetrieved] = useState(false);
  const [isRetrieving, setIsRetrieving] = useState(false);
  const [llmConfig, setLlmConfig] = useState(null);

  // Pre-populate form if coming from "Generate More"
  useEffect(() => {
    if (location.state?.currentStory) {
      const story = location.state.currentStory;
      setFormData({
        title: story.title || '',
        description: story.description || '',
        acceptanceCriteria: story.acceptanceCriteria && story.acceptanceCriteria.length > 0 
          ? story.acceptanceCriteria 
          : ['', '', '']
      });
      // Clear the state so form resets on next visit
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Fetch LLM config on component mount
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const config = await configService.getLLMConfig();
        setLlmConfig(config);
        console.log('✅ LLM config loaded:', config);
      } catch (error) {
        console.error('Failed to fetch LLM config:', error);
        // Use default fallback
        setLlmConfig({
          provider: 'Groq',
          model: 'llama-3.3-70b-versatile',
          displayName: 'Groq LLaMA'
        });
      }
    };

    fetchConfig();
  }, []);

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      acceptanceCriteria: ['', '', '']
    });
    setHasRetrieved(false);
    setExpandRegressionResults(false);
    setError(null);
    setSuccess(false);
  };

  const validateForm = () => {
    if (!formData.title.trim() || formData.title.length < 10) {
      setError('Title must be at least 10 characters');
      return false;
    }
    
    if (!formData.description.trim() || formData.description.length < 50) {
      setError('Description must be at least 50 characters');
      return false;
    }

    const acFiltered = formData.acceptanceCriteria.filter(ac => ac.trim() !== '');
    if (acFiltered.length === 0) {
      setError('Add at least one acceptance criteria');
      return false;
    }
    return true;
  };

  const handleRetrieve = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!validateForm()) return;

    try {
      setIsRetrieving(true);
      await fetchRegressionTestcases(formData, searchMethod, regressionRetrievalCount, accessToken);
      setHasRetrieved(true);
      setExpandRegressionResults(true);
    } catch (err) {
      setError(err.message || 'Failed to retrieve testcases');
      console.error('Retrieval error:', err);
    } finally {
      setIsRetrieving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!hasRetrieved) {
      setError('Please retrieve testcases first');
      return;
    }

    const acFiltered = formData.acceptanceCriteria.filter(ac => ac.trim() !== '');

    try {
      setRAGEnabled(true);
      setRAGSearchMethod(searchMethod);

      // Validation: Ensure generationCount is a valid number
      const finalGenerationCount = parseInt(generationCount, 10);
      if (isNaN(finalGenerationCount) || finalGenerationCount < 1 || finalGenerationCount > 20) {
        setError(`Invalid generation count: ${generationCount}. Please select a number between 1 and 20.`);
        return;
      }

      console.log('🔍 RAGGeneratorPage FINAL VERIFICATION:', { 
        generationCount, 
        finalGenerationCount,
        regressionRetrievalCount,
        generationCountType: typeof generationCount,
        finalCountType: typeof finalGenerationCount
      });
      
      console.log('✅ About to generate exactly:', {
        title: formData.title.substring(0, 50),
        retrieveCount: regressionRetrievalCount,
        generateCount: finalGenerationCount,
        searchMethod
      });

      const result = await generateTestCases(
        formData.title,
        formData.description,
        acFiltered,
        accessToken,
        { 
          enableRAG: true, 
          searchMethod, 
          regressionCount: regressionRetrievalCount, 
          generationCount: finalGenerationCount
        }
      );

      const storyId = result.storyId || result;
      console.log('✅ Store.generateTestCases completed, storyId:', storyId);
      
      // Save generation response to sessionStorage for display on results page
      if (result && result.ragIngestion) {
        try {
          sessionStorage.setItem('lastGenerationResponse', JSON.stringify({
            ragIngestion: result.ragIngestion,
            metadata: result.metadata
          }));
        } catch (e) {
          console.debug('Could not save generation response to sessionStorage');
        }
      }
      
      setSuccess(true);
      // 🔴 REMOVED: resetForm() was clearing form during loading
      // Form data persists so user can see what generated the test cases
      setTimeout(() => navigate(`/admin/rag-results/${storyId}`), 1500);
    } catch (err) {
      setError(err.message || 'Generation failed');
      console.error('Generation error:', err);
    }
  };

  const updateCriteria = (index, value) => {
    const newAC = [...formData.acceptanceCriteria];
    newAC[index] = value;
    setFormData(prev => ({ ...prev, acceptanceCriteria: newAC }));
  };

  const addCriteria = () => {
    setFormData(prev => ({
      ...prev,
      acceptanceCriteria: [...prev.acceptanceCriteria, '']
    }));
  };

  return (
    <div className="grid grid-cols-3 gap-8 min-h-screen">
      <div className="col-span-2 space-y-6">
        <h1 className="text-4xl font-bold">🧠 RAG Test Case Generator</h1>

        {success && <div className="bg-green-100 p-4 rounded-lg">✅ Test cases generated. Redirecting...</div>}
        {error && <div className="bg-red-100 p-4 rounded-lg">⚠️ {error}</div>}

        <form onSubmit={handleRetrieve} className="space-y-4 bg-white rounded-lg shadow-lg p-8">
          <div>
            <label className="block font-semibold mb-2">📝 Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="User story title..."
              minLength="10"
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
              required
            />
            <p className="text-sm text-gray-500 mt-1">Min 10 characters</p>
          </div>

          <div>
            <label className="block font-semibold mb-2">📄 Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Detailed description..."
              minLength="50"
              rows="5"
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
              required
            />
            <p className="text-sm text-gray-500 mt-1">Min 50 characters</p>
          </div>

          <div>
            <label className="block font-semibold mb-2">✅ Acceptance Criteria</label>
            <div className="space-y-2">
              {formData.acceptanceCriteria.map((ac, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={ac}
                  onChange={(e) => updateCriteria(idx, e.target.value)}
                  placeholder={`Criteria ${idx + 1}`}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-purple-500"
                />
              ))}
            </div>
            <button 
              type="button" 
              onClick={addCriteria} 
              className="text-purple-600 hover:text-purple-700 font-medium mt-2"
            >
              + Add Criteria
            </button>
          </div>

          <div className="space-y-3">
            {/* STEP 1: RETRIEVE BUTTON */}
            <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-300">
              <p className="text-xs font-bold text-blue-700 mb-2">📍 STEP 1 OF 2</p>
              <button
                type="submit"
                disabled={isRetrieving}
                className={`w-full py-3 font-bold rounded-lg transition text-white ${
                  hasRetrieved 
                    ? 'bg-gray-400 cursor-default opacity-50'
                    : 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50'
                }`}
              >
                {isRetrieving ? (
                  <span className="flex items-center justify-center gap-2">⏳ Searching MongoDB...</span>
                ) : hasRetrieved ? (
                  <span className="flex items-center justify-center gap-2">✓ {regressionTestcases?.length || 0} testcases retrieved</span>
                ) : (
                  <span className="flex items-center justify-center gap-2">🔍 Retrieve Testcases from MongoDB</span>
                )}
              </button>
            </div>

            {/* Status After Retrieve */}
            {hasRetrieved && (
              <div className="bg-green-100 border-2 border-green-400 rounded-lg p-3 animate-pulse">
                <p className="text-sm text-green-800 font-bold">✓ Step 1 Complete!</p>
                <p className="text-xs text-green-700 mt-1">Successfully retrieved {regressionTestcases?.length || 0} testcase(s) from MongoDB knowledge base</p>
                <p className="text-xs text-green-700 mt-2">Review retrieved testcases on the right panel • Then proceed to Step 2 →</p>
              </div>
            )}

            {/* STEP 2: GENERATE BUTTON */}
            <div className={`rounded-lg p-4 border-2 ${
              !hasRetrieved 
                ? 'bg-gray-100 border-gray-300' 
                : 'bg-purple-50 border-purple-300'
            }`}>
              <p className={`text-xs font-bold mb-2 ${
                !hasRetrieved 
                  ? 'text-gray-500' 
                  : 'text-purple-700'
              }`}>📍 STEP 2 OF 2</p>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!hasRetrieved || isLoading}
                className={`w-full py-3 font-bold rounded-lg transition text-white ${
                  !hasRetrieved
                    ? 'bg-gray-400 cursor-default opacity-50'
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50'
                }`}
              >
                {!hasRetrieved ? (
                  <span className="flex items-center justify-center gap-2">🔒 Complete Step 1 First</span>
                ) : isLoading ? (
                  <span className="flex items-center justify-center gap-2">✨ Generating {generationCount} new testcases...</span>
                ) : (
                  <span className="flex items-center justify-center gap-2">✨ Generate {generationCount} New Testcases</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="col-span-1 space-y-4">
        {/* Process Flow Indicator */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border-2 border-blue-300">
          <h3 className="text-sm font-bold text-gray-900 mb-3">📋 RAG Process Flow</h3>
          <div className="space-y-2 text-xs">
            <div className={`flex items-center gap-2 p-2 rounded ${
              hasRetrieved ? 'bg-green-100' : 'bg-blue-100'
            }`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
                hasRetrieved ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'
              }`}>1</span>
              <span className={`font-semibold ${
                hasRetrieved ? 'text-green-800' : 'text-blue-800'
              }`}>Retrieve testcases from MongoDB</span>
            </div>
            <div className={`flex items-center gap-2 p-2 rounded ${
              hasRetrieved ? 'bg-purple-100' : 'bg-gray-100'
            }`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
                hasRetrieved ? 'bg-purple-500 text-white' : 'bg-gray-400 text-white'
              }`}>2</span>
              <span className={`font-semibold ${
                hasRetrieved ? 'text-purple-800' : 'text-gray-600'
              }`}>Generate new testcases using context</span>
            </div>
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg p-6 border-2 border-blue-200">
          <h3 className="text-lg font-bold mb-4">✅ LLM Configuration</h3>
          <div className="space-y-2 text-sm">
            <p><strong>Provider:</strong> {llmConfig?.provider || 'GROQ'}</p>
            <p><strong>Model:</strong> {llmConfig?.model || 'llama-3.3-70b-versatile'}</p>
            <p className="text-xs text-green-600 mt-2">✓ Ready for generation</p>
            {llmConfig?.description && <p className="text-xs text-gray-600 mt-2">{llmConfig.description}</p>}
          </div>
        </div>

        {/* SECTION 1: Regression Testcases Retrieval Settings */}
        <div className="bg-indigo-50 rounded-lg p-6 border-2 border-indigo-300">
          <h3 className="text-lg font-bold mb-1">📚 Regression Retrieval Settings</h3>
          <p className="text-xs text-gray-600 mb-4">Configure how to fetch relevant testcases from MongoDB</p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">🔍 Search Strategy</label>
              <select 
                value={searchMethod} 
                onChange={(e) => setSearchMethod(e.target.value)} 
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500"
              >
                <option value="hybrid">🎯 Hybrid (60% Vector + 40% Keyword)</option>
                <option value="vector">📊 Vector (Semantic Similarity)</option>
                <option value="keyword">🔤 BM25 (Keyword Matching)</option>
              </select>
              <p className="text-xs text-gray-600 mt-1">Hybrid is recommended for balanced results</p>
            </div>
            
            <div>
              <label className="block text-sm font-semibold mb-2">📥 Retrieve Count</label>
              <div className="bg-white rounded-lg p-4 border-2 border-indigo-200 hover:border-indigo-400 transition">
                <div className="slider-container">
                  <input 
                    type="range" 
                    min="1" 
                    max="50" 
                    value={regressionRetrievalCount} 
                    onChange={(e) => setRegressionRetrievalCount(parseInt(e.target.value))} 
                    className="slider-input slider-track"
                  />
                  <span className="slider-count-display-retrieval">{regressionRetrievalCount}</span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <p className="text-xs text-gray-600">Number of testcases to retrieve</p>
                  <p className="text-xs font-bold text-indigo-600">{regressionRetrievalCount}/50</p>
                </div>
              </div>
            </div>
          </div>

          {/* Retrieved Testcases Preview - Integrated into Settings */}
          {hasRetrieved && (
            <div className="mt-4 pt-4 border-t-2 border-green-300 bg-green-50 rounded-lg p-3">
              <button
                type="button"
                onClick={() => setExpandRegressionResults(!expandRegressionResults)}
                className="text-sm font-semibold text-green-700 hover:text-green-800 flex items-center gap-1 w-full"
              >
                {expandRegressionResults ? '▼' : '▶'} 📚 Retrieved Testcases ({regressionTestcases?.length || 0})
              </button>

              {expandRegressionResults && (
                <div className="mt-3">
                  <RegressionTestcasesPanel 
                    userStory={formData} 
                    searchMethod={searchMethod} 
                    maxCount={regressionRetrievalCount}
                    onCountChange={setRegressionRetrievalCount}
                  />
                </div>
              )}
            </div>
          )}
          
          {!hasRetrieved && (
            <div className="mt-4 pt-4 border-t-2 border-indigo-200 text-center">
              <p className="text-sm text-indigo-600 font-semibold">👉 Click "Retrieve Relevant Testcases" above to see MongoDB results</p>
            </div>
          )}
        </div>

        {/* SECTION 2: Test Case Generation Settings */}
        <div className="bg-purple-50 rounded-lg p-6 border-2 border-purple-300">
          <h3 className="text-lg font-bold mb-1">✨ Generation Settings</h3>
          <p className="text-xs text-gray-600 mb-4">Configure testcase generation based on regression context</p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">📊 Generate Count</label>
              <div className="bg-white rounded-lg p-4 border-2 border-purple-200 hover:border-purple-400 transition">
                <div className="slider-container">
                  <input 
                    type="range" 
                    min="1" 
                    max="20" 
                    value={generationCount} 
                    onChange={(e) => {
                      const newVal = parseInt(e.target.value);
                      console.log('🎚️ SLIDER MOVED: generationCount now =', newVal);
                      setGenerationCount(newVal);
                    }}
                    className="slider-input slider-track"
                  />
                  <span className="slider-count-display-generation">{generationCount}</span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <p className="text-xs text-gray-600">Number of new testcases to generate</p>
                  <p className="text-xs font-bold text-purple-600">{generationCount}/20</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-3 border-l-4 border-purple-400">
              <p className="text-xs text-gray-700">
                <strong>💡 Generation Plan:</strong><br/>
                ✓ Retrieves {regressionRetrievalCount} domain-specific testcases<br/>
                ✓ Generates exactly <span className="font-bold text-purple-600">{generationCount} new testcases</span><br/>
                ✓ Uses {llmConfig?.provider || 'GROQ'} ({llmConfig?.model?.split('-')?.slice(0, 2)?.join('-') || 'llama-3.3'}) LLM<br/>
                <span className="text-xs mt-2 block text-indigo-600">Result: You will get exactly {generationCount} test cases</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


export default RAGGeneratorPage;
