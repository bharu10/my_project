import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

class DeepEvalService {
  /**
   * Evaluate a test case
   */
  async evaluateTestCase(testcase) {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/deepeval/evaluate`,
        testcase,
        { timeout: 60000 }
      );
      return response.data;
    } catch (error) {
      console.error('Evaluation failed:', error);
      throw error;
    }
  }

  /**
   * Get evaluation result for a test case
   */
  async getEvaluationResult(testcaseId) {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/deepeval/results/${testcaseId}`
      );
      return response.data;
    } catch (error) {
      console.error('Failed to fetch evaluation result:', error);
      throw error;
    }
  }

  /**
   * Get all evaluation results
   */
  async getAllResults(limit = 50, skip = 0) {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/deepeval/all-results`,
        { params: { limit, skip } }
      );
      return response.data;
    } catch (error) {
      console.error('Failed to fetch results:', error);
      throw error;
    }
  }

  /**
   * Get metrics summary
   */
  async getMetricsSummary() {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/deepeval/metrics-summary`
      );
      return response.data;
    } catch (error) {
      console.error('Failed to fetch metrics summary:', error);
      throw error;
    }
  }
}

export default new DeepEvalService();
