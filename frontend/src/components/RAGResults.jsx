// frontend/src/components/RAGResults.jsx
import React from 'react';
import { useRAGStore } from '../rag_pipeline/store/ragStore';

export const RAGResults = () => {
  const { ragResults, ragContext, ragMetadata, isRAGLoading, ragError } = useRAGStore();

  if (!ragResults.length && !ragError) return null;

  return (
    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">
          📖 Retrieved Knowledge Base
        </h3>
        {isRAGLoading && (
          <span className="text-sm text-indigo-600 font-medium animate-pulse">
            Searching...
          </span>
        )}
      </div>

      {ragError && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-3 py-2 rounded text-sm">
          ⚠️ RAG context unavailable: {ragError}. Test cases will be generated without RAG enhancement.
        </div>
      )}

      {ragResults && ragResults.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            Found <span className="text-indigo-600 font-bold">{ragResults.length}</span> relevant test cases:
          </p>
          
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {ragResults.map((result, idx) => (
              <div key={idx} className="bg-white bg-opacity-70 rounded p-2 border-l-4 border-indigo-400">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-indigo-700 truncate">
                      {result.title || `Test Case ${idx + 1}`}
                    </p>
                    <p className="text-xs text-gray-600 line-clamp-2">
                      {result.description || result.content || result.summary}
                    </p>
                  </div>
                  {result.relevanceScore && (
                    <div className="flex-shrink-0">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                        {(result.relevanceScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  )}
                </div>
                {result.source && (
                  <p className="text-xs text-gray-500 mt-1">
                    Source: {result.source}
                  </p>
                )}
              </div>
            ))}
          </div>

          {ragContext && (
            <div className="bg-indigo-100 rounded p-3 border border-indigo-300">
              <p className="text-xs font-semibold text-indigo-900 mb-1">🔍 Context Summary</p>
              <p className="text-xs text-indigo-800 line-clamp-3">
                {ragContext}
              </p>
            </div>
          )}

          {ragMetadata && (
            <div className="bg-white rounded p-2 text-xs text-gray-600 space-y-1">
              {ragMetadata.summary && (
                <div>
                  <strong>Strategy:</strong> {ragMetadata.summary}
                </div>
              )}
              {ragMetadata.stats && (
                <div>
                  <strong>Search Time:</strong> {ragMetadata.stats.queryTime?.toFixed(2)}ms
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RAGResults;
