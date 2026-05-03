import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  currentEvaluation: null,
  evaluationHistory: [],
  metrics: null,
  summary: null,
  loading: false,
  error: null
};

const evaluationSlice = createSlice({
  name: 'deepeval_evaluation',
  initialState,
  reducers: {
    setCurrentEvaluation: (state, action) => {
      state.currentEvaluation = action.payload;
      if (action.payload) {
        state.evaluationHistory.unshift(action.payload);
      }
    },
    setMetrics: (state, action) => {
      state.metrics = action.payload;
    },
    setSummary: (state, action) => {
      state.summary = action.payload;
    },
    setEvaluationHistory: (state, action) => {
      state.evaluationHistory = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    }
  }
});

export const {
  setCurrentEvaluation,
  setMetrics,
  setSummary,
  setEvaluationHistory,
  setLoading,
  setError,
  clearError
} = evaluationSlice.actions;

export default evaluationSlice.reducer;
