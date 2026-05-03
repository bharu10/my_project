import { create } from 'zustand';

export const useDeepEvalEvaluationStore = create((set) => ({
  currentEvaluation: null,
  evaluationHistory: [],
  metrics: null,
  summary: null,
  loading: false,
  error: null,

  // Actions
  setCurrentEvaluation: (evaluation) => set({ currentEvaluation: evaluation }),
  setMetrics: (metrics) => set({ metrics }),
  setSummary: (summary) => set({ summary }),
  setEvaluationHistory: (history) => set({ evaluationHistory: history }),
  addToHistory: (evaluation) => set((state) => ({
    evaluationHistory: [evaluation, ...state.evaluationHistory]
  })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  reset: () => set({
    currentEvaluation: null,
    evaluationHistory: [],
    metrics: null,
    summary: null,
    loading: false,
    error: null
  })
}));
