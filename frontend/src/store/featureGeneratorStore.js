// frontend/src/store/featureGeneratorStore.js
import create from 'zustand';

export const useFeatureGeneratorStore = create((set, get) => ({
  // State
  testCases: [],
  selectedTestCase: null,
  featureText: '',
  isLoadingFeature: false,
  isLoadingScripts: false,
  error: null,
  generatedScripts: [],
  framework: 'cypress',
  language: 'javascript',

  // Actions
  
  /**
   * Fetch test cases from backend (from test case generator)
   */
  setTestCases: (testCases) => set({ testCases }),
  
  /**
   * Select a test case for conversion
   */
  selectTestCase: (testCase) => set({ selectedTestCase: testCase }),

  /**
   * Convert selected test case to feature file
   */
  convertTestCaseToFeature: async (storyId, testCaseId) => {
    set({ isLoadingFeature: true, error: null });
    try {
      const response = await fetch('/api/feature/convert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ storyId, testCaseId })
      });

      if (!response.ok) {
        throw new Error(`Failed to convert test case: ${response.statusText}`);
      }

      const result = await response.json();
      set({
        featureText: result.data.featureText,
        isLoadingFeature: false
      });

      return result.data;
    } catch (err) {
      const errorMsg = err.message || 'Failed to convert test case to feature file';
      set({ error: errorMsg, isLoadingFeature: false });
      throw err;
    }
  },

  /**
   * Convert raw test steps text to feature file
   */
  convertTextToFeature: async ({ title, stepsText, preconditions, expectedResult }) => {
    set({ isLoadingFeature: true, error: null });
    try {
      const response = await fetch('/api/feature/convert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ title, stepsText, preconditions, expectedResult })
      });

      if (!response.ok) {
        throw new Error(`Failed to convert steps text: ${response.statusText}`);
      }

      const result = await response.json();
      set({
        featureText: result.data.featureText,
        isLoadingFeature: false
      });

      return result.data;
    } catch (err) {
      const errorMsg = err.message || 'Failed to convert text to feature file';
      set({ error: errorMsg, isLoadingFeature: false });
      throw err;
    }
  },

  /**
   * Generate scripts from feature file
   */
  generateScriptsFromFeature: async (featureText, framework, language) => {
    set({ isLoadingScripts: true, error: null });
    try {
      const state = get();
      const storyId = state.selectedTestCase?.storyId || null;

      const body = {
        featureText,
        options: { framework, language }
      };

      if (storyId) {
        body.storyId = storyId;
      }

      const response = await fetch('/api/feature/generate-scripts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        throw new Error(`Failed to generate scripts: ${response.statusText}`);
      }

      const result = await response.json();
      set({
        generatedScripts: result.data.scripts,
        framework,
        language,
        isLoadingScripts: false
      });

      return result.data.scripts;
    } catch (err) {
      const errorMsg = err.message || 'Failed to generate scripts from feature file';
      set({ error: errorMsg, isLoadingScripts: false });
      throw err;
    }
  },

  /**
   * Update framework selection
   */
  setFramework: (framework) => set({ framework }),

  /**
   * Update language selection
   */
  setLanguage: (language) => set({ language }),

  /**
   * Update feature text manually
   */
  setFeatureText: (featureText) => set({ featureText }),

  /**
   * Clear error message
   */
  clearError: () => set({ error: null }),

  /**
   * Reset feature state
   */
  reset: () => set({
    selectedTestCase: null,
    featureText: '',
    generatedScripts: [],
    error: null,
    isLoadingFeature: false,
    isLoadingScripts: false
  })
}));
