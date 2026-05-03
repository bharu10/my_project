import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  testcases: [],
  selectedTestcase: null,
  loading: false,
  error: null
};

const testcaseSlice = createSlice({
  name: 'deepeval_testcases',
  initialState,
  reducers: {
    setTestcases: (state, action) => {
      state.testcases = action.payload;
    },
    addTestcase: (state, action) => {
      state.testcases.unshift(action.payload);
    },
    selectTestcase: (state, action) => {
      state.selectedTestcase = action.payload;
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
  setTestcases,
  addTestcase,
  selectTestcase,
  setLoading,
  setError,
  clearError
} = testcaseSlice.actions;

export default testcaseSlice.reducer;
