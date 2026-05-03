// frontend/src/components/RAGOptions.jsx
import React from 'react';
import { useRAGStore } from '../store/ragStore';

export const RAGOptions = ({ disabled = false }) => {
  const {
    ragEnabled,
    ragSearchMethod,
    ragMaxResults,
    ragUseReranking,
    setRAGEnabled,
    setRAGSearchMethod,
    setRAGMaxResults,
    setRAGUseReranking
  } = useRAGStore();

  return (
    <div className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200 rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">🧠 RAG Enhancement</h3>
          <p className="text-sm text-gray-600">Retrieval-Augmented Generation for smarter test cases</p>
        </div>
        <label className="flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={ragEnabled}
            onChange={(e) => setRAGEnabled(e.target.checked)}
            disabled={disabled}
            className="w-5 h-5 text-purple-600 bg-white border-gray-300 rounded focus:ring-purple-500 cursor-pointer"
          />
          <span className="ml-2 text-sm font-medium text-gray-700">
            {ragEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </label>
      </div>

      {ragEnabled && (
        <div className="space-y-4 bg-white bg-opacity-60 rounded p-3">
          {/* Search Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Method
            </label>
            <select
              value={ragSearchMethod}
              onChange={(e) => setRAGSearchMethod(e.target.value)}
              disabled={disabled}
              className="w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500 disabled:opacity-50"
            >
              <option value="vector">
                🎯 Vector Search (Semantic similarity)
              </option>
              <option value="keyword">
                📚 Keyword Search (Exact matches)
              </option>
              <option value="hybrid">
                🔀 Hybrid (Both methods combined)
              </option>
            </select>
            <p className="mt-1 text-xs text-gray-500">
              {ragSearchMethod === 'vector' && 'Uses embeddings to find semantically similar test cases'}
              {ragSearchMethod === 'keyword' && 'Searches for exact keyword matches in existing test cases'}
              {ragSearchMethod === 'hybrid' && 'Combines semantic and keyword search for best results'}
            </p>
          </div>

          {/* Max Results */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Retrieved Documents: {ragMaxResults}
            </label>
            <input
              type="range"
              min="1"
              max="20"
              value={ragMaxResults}
              onChange={(e) => setRAGMaxResults(parseInt(e.target.value))}
              disabled={disabled}
              className="w-full h-2 bg-purple-200 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Faster (1)</span>
              <span>More context (20)</span>
            </div>
          </div>

          {/* Reranking */}
          <label className="flex items-center cursor-pointer bg-blue-50 p-2 rounded">
            <input
              type="checkbox"
              checked={ragUseReranking}
              onChange={(e) => setRAGUseReranking(e.target.checked)}
              disabled={disabled}
              className="w-4 h-4 text-blue-600 bg-white border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="ml-2 text-sm font-medium text-gray-700">
              ⚡ Use Reranking (Improves relevance)
            </span>
          </label>

          <div className="bg-blue-100 border-l-4 border-blue-500 p-3 rounded text-sm text-blue-800">
            ✓ RAG will retrieve similar test cases and use them to enhance your generated test cases
          </div>
        </div>
      )}
    </div>
  );
};

export default RAGOptions;
