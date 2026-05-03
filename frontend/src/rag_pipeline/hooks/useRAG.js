/**
 * useRAG - React Hook for RAG Pipeline Operations
 * Encapsulates Groq LLM and RAG search functionality
 */

import { useState, useCallback } from 'react';
import groqConfig from '../config/groqConfig';
import groqLLMService from '../services/groqLLMService';
import ragSearchService from '../services/ragSearchService';

export const useRAG = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchResults, setSearchResults] = useState([]);

  /**
   * Check if Groq is configured
   */
  const isConfigured = useCallback(() => {
    return groqConfig.isConfigured();
  }, []);

  /**
   * Get configuration status
   */
  const getConfigStatus = useCallback(() => {
    const validation = groqConfig.validate();
    return {
      configured: validation.valid,
      errors: validation.errors,
      model: groqConfig.model,
      safeConfig: groqConfig.getSafeConfig()
    };
  }, []);

  /**
   * Search for test cases
   */
  const search = useCallback(async (query, options = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const results = await ragSearchService.searchTestcases(query, options);
      setSearchResults(results);
      return results;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get regression test cases
   */
  const getRegressionTestcases = useCallback(async (userStory, options = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const results = await ragSearchService.getRegressionTestcases(userStory, options);
      setSearchResults(results);
      return results;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Generate test cases with RAG context
   */
  const generateWithRAG = useCallback(async (userStory, options = {}) => {
    if (!isConfigured()) {
      setError('Groq is not configured');
      throw new Error('Groq is not configured');
    }

    setIsLoading(true);
    setError(null);
    try {
      // Get regression test cases as context
      let ragContext = [];
      if (options.useRegression !== false) {
        ragContext = await ragSearchService.getRegressionTestcases(userStory, {
          count: options.regressionCount || 5,
          searchMethod: options.searchMethod || 'hybrid'
        });
      }

      // Generate test cases with RAG context
      const testCases = await groqLLMService.generateTestCasesWithRAG(
        userStory,
        ragContext,
        options
      );

      return {
        testCases,
        ragContext,
        model: groqConfig.model
      };
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured]);

  /**
   * Clear errors
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Get search method options
   */
  const getSearchOptions = useCallback(() => {
    return ragSearchService.getSearchMethodOptions();
  }, []);

  /**
   * Get model info
   */
  const getModelInfo = useCallback(() => {
    return groqLLMService.getModelInfo();
  }, []);

  return {
    // State
    isLoading,
    error,
    searchResults,
    
    // Configuration
    isConfigured,
    getConfigStatus,
    getModelInfo,
    getSearchOptions,
    
    // Operations
    search,
    getRegressionTestcases,
    generateWithRAG,
    clearError
  };
};

export default useRAG;
