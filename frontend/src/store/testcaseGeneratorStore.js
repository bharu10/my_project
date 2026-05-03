// frontend/src/store/testcaseGeneratorStore.js
import { create } from 'zustand';

export const useTestCaseGeneratorStore = create((set, get) => ({
  stories: [],
  testCases: [],
  currentStory: null,
  isLoading: false,
  error: null,

  // Fetch user stories
  fetchStories: async (accessToken) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('http://localhost:8000/api/stories', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) throw new Error('Failed to fetch stories');

      const data = await response.json();
      set({ stories: data.data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  // Generate test cases
  generateTestCases: async (title, description, acceptanceCriteria, accessToken, options = {}) => {
    set({ isLoading: true, error: null });
    try {
      const body = {
        title,
        description,
        acceptanceCriteria,
        options: {}
      };

      // Add all options if provided
      if (options && Object.keys(options).length > 0) {
        const genCount = options.generationCount !== undefined ? parseInt(options.generationCount, 10) : 5;
        const ragCount = options.regressionCount !== undefined ? parseInt(options.regressionCount, 10) : 5;
        
        body.options = {
          enableRAG: options.enableRAG || false,
          searchMethod: options.searchMethod || 'hybrid',
          ragSearchMethod: options.searchMethod || 'hybrid',
          ragMaxResults: ragCount,  // ✅ For RAG context ONLY
          regressionCount: ragCount,  // ✅ Frontend tracking
          generationCount: genCount   // ✅ CRITICAL: Controls NEW test case generation count
        };
        
        console.log('🔍 GeneratorStore: Options provided', {
          generationCount: genCount,
          regressionCount: ragCount,
          enableRAG: options.enableRAG
        });
      } else {
        // Set defaults if no options
        body.options = {
          enableRAG: false,
          generationCount: 5,
          ragMaxResults: 5,
          regressionCount: 5
        };
        console.log('🔍 GeneratorStore: Using default options (generationCount=5)');
      }
      
      console.log('📤 GeneratorStore sending body:', JSON.stringify(body, null, 2));

      const response = await fetch('http://localhost:8000/api/testcases/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) throw new Error('Failed to generate test cases');

      const data = await response.json();
      const { story, testCases } = data.data;

      console.log('📥 GeneratorStore received response:', {
        storyId: story?.id,
        testCasesCount: testCases?.length,
        expectedCount: body.options.generationCount,
        countMatch: testCases?.length === body.options.generationCount ? '✅' : '❌'
      });

      set({
        currentStory: story,
        testCases,
        stories: [...get().stories, story],
        isLoading: false
      });

      return story.id;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // Fetch test cases for story
  fetchTestCases: async (storyId, accessToken) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`http://localhost:8000/api/testcases/story/${storyId}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) throw new Error('Failed to fetch test cases');

      const data = await response.json();
      set({ testCases: data.data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  // Update test case
  updateTestCase: async (storyId, testCaseId, updates, accessToken) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/testcases/story/${storyId}/${testCaseId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`
          },
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) throw new Error('Failed to update test case');

      const data = await response.json();
      set(state => ({
        testCases: state.testCases.map(tc => 
          tc.id === testCaseId ? data.data : tc
        )
      }));

      return true;
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },

  // Delete test case
  deleteTestCase: async (storyId, testCaseId, accessToken) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/testcases/story/${storyId}/${testCaseId}`,
        {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );

      if (!response.ok) throw new Error('Failed to delete test case');

      set(state => ({
        testCases: state.testCases.filter(tc => tc.id !== testCaseId)
      }));

      return true;
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  }
}));
