// frontend/src/store/testcaseStore.js
import { create } from 'zustand';

export const useTestCaseStore = create((set, get) => ({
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
  generateTestCases: async (title, description, acceptanceCriteria, accessToken, options) => {
    set({ isLoading: true, error: null });
    console.log('🔍 Store.generateTestCases called with:', { 
      title, 
      descriptionLength: description.length,
      acCount: acceptanceCriteria.length,
      accessToken: accessToken ? 'present' : 'missing',
      options: JSON.stringify(options),
      generationCountInOptions: options?.generationCount,
      fullOptions: options
    });
    try {
      const body = {
        title,
        description,
        acceptanceCriteria,
        options: {}
      };

      // Add all options if provided
      if (options) {
        const genCount = options.generationCount !== undefined ? parseInt(options.generationCount, 10) : 5;
        const ragCount = options.regressionCount !== undefined ? parseInt(options.regressionCount, 10) : 5;
        
        body.options = {
          enableRAG: options.enableRAG || false,
          searchMethod: options.searchMethod || 'hybrid',
          ragSearchMethod: options.searchMethod || 'hybrid',
          ragMaxResults: ragCount,  // ✅ For RAG context ONLY - limits regression test case retrieval
          regressionCount: ragCount,  // ✅ Frontend tracking only
          generationCount: genCount   // ✅ CRITICAL: Controls how many NEW test cases to generate (NOT regression count)
        };
        console.log('✅ Store options constructed:', {
          generationCountRaw: options.generationCount,
          generationCountParsed: genCount,
          regressionCountRaw: options.regressionCount,
          regressionCountParsed: ragCount,
          separatedOptions: {
            generationCount: genCount,
            ragMaxResults_for_context: ragCount
          },
          allOptions: body.options
        });
      }

      console.log('📤 Store sending request body:', JSON.stringify(body, null, 2));
      console.log('🎯 CRITICAL: Exact generationCount being sent:', {
        fromOptions: options?.generationCount,
        inBody: body.options.generationCount,
        type: typeof body.options.generationCount
      });

      // Log the exact HTTP request body
      console.log('📡 NETWORK: About to POST to /api/testcases/generate with body.options:', body.options);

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

      console.log('📥 Backend response received:', {
        storyId: story?.id,
        testCasesCount: testCases?.length,
        testCasesArray: testCases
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
    console.log('🔍 fetchTestCases: Starting fetch for storyId:', storyId);
    try {
      const response = await fetch(`http://localhost:8000/api/testcases/story/${storyId}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) throw new Error('Failed to fetch test cases');

      const data = await response.json();
      console.log('📥 fetchTestCases: API response:', {
        storyId,
        responseData: data,
        dataCount: data.data ? data.data.length : 0,
        firstCase: data.data ? data.data[0] : null
      });

      set({ testCases: data.data, isLoading: false });
      console.log('✅ fetchTestCases: Store updated with', data.data.length, 'test cases');
    } catch (error) {
      console.error('❌ fetchTestCases error:', error);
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
