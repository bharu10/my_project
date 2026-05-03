// frontend/src/store/testscriptGeneratorStore.js
import { create } from 'zustand';

export const useTestScriptGeneratorStore = create((set, get) => ({
  stories: [],
  scripts: [],
  currentStory: null,
  scriptsCache: {},  // Cache scripts by storyId
  isLoading: false,
  error: null,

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

  generateScripts: async (title, description, acceptanceCriteria, accessToken, options = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('http://localhost:8000/api/scripts/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          title,
          description,
          acceptanceCriteria,
          options
        })
      });
      if (!response.ok) throw new Error('Failed to generate scripts');
      const data = await response.json();
      const { storyId, scripts } = data.data;
      
      const newScripts = scripts || [];
      set(state => ({
        currentStory: { id: storyId, title, description, acceptanceCriteria },
        scripts: newScripts,
        scriptsCache: {
          ...state.scriptsCache,
          [storyId]: newScripts
        },
        stories: [...state.stories, { id: storyId, title, description, acceptanceCriteria }],
        isLoading: false
      }));
      return storyId;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  fetchScripts: async (storyId, accessToken) => {
    // Check if scripts are already cached
    const cached = get().scriptsCache[storyId];
    if (cached && cached.length > 0) {
      set({ scripts: cached, isLoading: false });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`http://localhost:8000/api/scripts/story/${storyId}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch scripts');
      const data = await response.json();
      const fetchedScripts = data.data || [];
      set(state => ({
        scripts: fetchedScripts,
        scriptsCache: {
          ...state.scriptsCache,
          [storyId]: fetchedScripts
        },
        isLoading: false
      }));
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  setCurrentStory: (storyId, title, description, acceptanceCriteria) => {
    set({ currentStory: { id: storyId, title, description, acceptanceCriteria } });
  },

  updateScript: async (storyId, scriptId, updates, accessToken) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/scripts/story/${storyId}/${scriptId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`
          },
          body: JSON.stringify(updates)
        }
      );
      if (!response.ok) throw new Error('Failed to update script');
      const data = await response.json();
      set(state => {
        const updatedScripts = state.scripts.map(s => s.id === scriptId ? data.data : s);
        return {
          scripts: updatedScripts,
          scriptsCache: {
            ...state.scriptsCache,
            [storyId]: updatedScripts
          }
        };
      });
      return true;
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },

  deleteScript: async (storyId, scriptId, accessToken) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/scripts/story/${storyId}/${scriptId}`,
        {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );
      if (!response.ok) throw new Error('Failed to delete script');
      set(state => {
        const filteredScripts = state.scripts.filter(s => s.id !== scriptId);
        return {
          scripts: filteredScripts,
          scriptsCache: {
            ...state.scriptsCache,
            [storyId]: filteredScripts
          }
        };
      });
      return true;
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },

  exportScript: async (scriptIds, format, accessToken, storyId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/export/${format}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ scriptIds, storyId })  // Include storyId for context
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Export failed with status ${response.status}`);
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Determine file extension based on format
      let extension = format;
      if (format === 'json') extension = 'json';
      else if (format === 'csv') extension = 'csv';
      
      link.download = `scripts-${Date.now()}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      return true;
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
  setError: (error) => set({ error })
}));
