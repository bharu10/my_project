import { create } from 'zustand';

export const useDeepEvalTestcaseStore = create((set) => ({
  testcases: [],
  selectedTestcase: null,
  loading: false,
  error: null,

  // Actions
  setTestcases: (testcases) => set({ testcases }),
  addTestcase: (testcase) => set((state) => ({
    testcases: [testcase, ...state.testcases]
  })),
  selectTestcase: (testcase) => set({ selectedTestcase: testcase }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  reset: () => set({
    testcases: [],
    selectedTestcase: null,
    loading: false,
    error: null
  })
}));
