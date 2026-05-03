// frontend/src/store/ragStore.js
import { create } from 'zustand';

export const useRAGStore = create((set, get) => ({
  // State
  ragEnabled: false,
  ragSearchMethod: 'hybrid',
  ragMaxResults: 5,
  ragUseReranking: true,
  ragResults: [],
  ragContext: null,
  ragMetadata: null,
  isRAGLoading: false,
  ragError: null,
  
  // Analytics & Dashboard
  dashboardData: null,
  feedbackAnalytics: null,
  queryPerformance: null,
  cacheStatus: null,
  isDashboardLoading: false,

  // Settings
  setRAGEnabled: (enabled) => set({ ragEnabled: enabled }),
  setRAGSearchMethod: (method) => set({ ragSearchMethod: method }),
  setRAGMaxResults: (max) => set({ ragMaxResults: Math.max(1, Math.min(20, max)) }),
  setRAGUseReranking: (useReranking) => set({ ragUseReranking: useReranking }),

  // Execute RAG query
  executeRAGQuery: async (userStory, accessToken) => {
    set({ isRAGLoading: true, ragError: null });
    try {
      const response = await fetch('http://localhost:8000/api/rag/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          userStory,
          options: {
            searchMethod: get().ragSearchMethod,
            maxResults: get().ragMaxResults
          }
        })
      });

      if (!response.ok) {
        console.warn('RAG query failed, continuing without RAG context');
        set({ isRAGLoading: false });
        return null;
      }

      const data = await response.json();
      const { results, context, summary, stats } = data.data;

      set({
        ragResults: results || [],
        ragContext: context,
        ragMetadata: { summary, stats },
        isRAGLoading: false
      });

      return { results, context, summary, stats };
    } catch (error) {
      console.warn('RAG query error:', error.message);
      set({ ragError: error.message, isRAGLoading: false });
      return null; // Graceful fallback
    }
  },

  // Record feedback
  recordFeedback: async (storyId, testCaseId, feedback, accessToken) => {
    try {
      const response = await fetch('http://localhost:8000/api/rag/management/feedback/record', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          storyId,
          testCaseId,
          isUseful: feedback.isUseful,
          rating: feedback.rating,
          notes: feedback.notes,
          ragEnhanced: get().ragEnabled,
          retrievedDocuments: get().ragResults
        })
      });

      if (!response.ok) throw new Error('Failed to record feedback');

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Feedback recording error:', error);
      throw error;
    }
  },

  // Get story analytics
  fetchStoryAnalytics: async (storyId, accessToken) => {
    set({ isDashboardLoading: true });
    try {
      const response = await fetch(
        `http://localhost:8000/api/rag/management/feedback/analytics/${storyId}`,
        {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );

      if (!response.ok) throw new Error('Failed to fetch analytics');

      const data = await response.json();
      set({ feedbackAnalytics: data.data, isDashboardLoading: false });
      return data.data;
    } catch (error) {
      console.error('Analytics error:', error);
      set({ isDashboardLoading: false });
      throw error;
    }
  },

  // Get dashboard data
  fetchDashboard: async (accessToken) => {
    set({ isDashboardLoading: true });
    try {
      const response = await fetch('http://localhost:8000/api/rag/management/dashboard', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) throw new Error('Failed to fetch dashboard');

      const data = await response.json();
      set({ dashboardData: data.data, isDashboardLoading: false });
      return data.data;
    } catch (error) {
      console.error('Dashboard error:', error);
      set({ isDashboardLoading: false });
      throw error;
    }
  },

  // Get query performance stats
  fetchQueryPerformance: async (days = 7, accessToken) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/rag/management/query-performance?days=${days}`,
        {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );

      if (!response.ok) throw new Error('Failed to fetch performance stats');

      const data = await response.json();
      set({ queryPerformance: data.data });
      return data.data;
    } catch (error) {
      console.error('Performance stats error:', error);
      throw error;
    }
  },

  // Get cache status
  fetchCacheStatus: async (accessToken) => {
    try {
      const response = await fetch('http://localhost:8000/api/rag/management/cache/status', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) throw new Error('Failed to fetch cache status');

      const data = await response.json();
      set({ cacheStatus: data.data });
      return data.data;
    } catch (error) {
      console.error('Cache status error:', error);
      throw error;
    }
  },

  // Clear cache
  clearCache: async (accessToken) => {
    try {
      const response = await fetch('http://localhost:8000/api/rag/management/cache/invalidate', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) throw new Error('Failed to clear cache');

      return true;
    } catch (error) {
      console.error('Cache clear error:', error);
      throw error;
    }
  },

  // Reset RAG state
  resetRAG: () => set({
    ragResults: [],
    ragContext: null,
    ragMetadata: null,
    ragError: null
  })
}));
