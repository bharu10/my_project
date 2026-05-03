const logger = require('../../utils/logger');
const testcaseEvaluator = require('../evaluators/testcaseEvaluator');
const EvaluationResult = require('../models/evaluationResult');

class EvaluationService {
  /**
   * Evaluate a single test case
   */
  async evaluateTestCase(testcase) {
    try {
      const result = await testcaseEvaluator.evaluateTestCase(testcase);
      return result;
    } catch (error) {
      logger.error('Evaluation service error:', error);
      throw error;
    }
  }

  /**
   * Get evaluation results for a test case
   */
  async getEvaluationResult(testcaseId) {
    try {
      const result = await EvaluationResult.findOne({ 
        test_case_id: testcaseId 
      }).sort({ evaluation_timestamp: -1 });
      
      return result;
    } catch (error) {
      logger.error('Failed to fetch evaluation result:', error);
      throw error;
    }
  }

  /**
   * Get all evaluation results
   */
  async getAllResults(limit = 50, skip = 0) {
    try {
      const results = await EvaluationResult.find()
        .sort({ evaluation_timestamp: -1 })
        .limit(limit)
        .skip(skip);
      
      const total = await EvaluationResult.countDocuments();
      
      return { results, total, limit, skip };
    } catch (error) {
      logger.error('Failed to fetch results:', error);
      throw error;
    }
  }

  /**
   * Get evaluation metrics summary
   */
  async getMetricsSummary() {
    try {
      const results = await EvaluationResult.find().limit(100);
      
      if (results.length === 0) {
        return {
          avg_answer_relevancy: 0,
          avg_bias: 0,
          avg_contextual_relevancy: 0,
          avg_faithfulness: 0,
          avg_hallucination: 0,
          pass_rate: 0
        };
      }

      const metrics = {
        answer_relevancy: [],
        bias: [],
        contextual_relevancy: [],
        faithfulness: [],
        hallucination: [],
        passed: 0
      };

      results.forEach(result => {
        metrics.answer_relevancy.push(result.metrics.answer_relevancy.score);
        metrics.bias.push(result.metrics.bias.score);
        metrics.contextual_relevancy.push(result.metrics.contextual_relevancy.score);
        metrics.faithfulness.push(result.metrics.faithfulness.score);
        metrics.hallucination.push(result.metrics.hallucination.score);
        if (result.overall_verdict.passed) metrics.passed++;
      });

      const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

      return {
        avg_answer_relevancy: parseFloat(avg(metrics.answer_relevancy).toFixed(2)),
        avg_bias: parseFloat(avg(metrics.bias).toFixed(2)),
        avg_contextual_relevancy: parseFloat(avg(metrics.contextual_relevancy).toFixed(2)),
        avg_faithfulness: parseFloat(avg(metrics.faithfulness).toFixed(2)),
        avg_hallucination: parseFloat(avg(metrics.hallucination).toFixed(2)),
        pass_rate: parseFloat(((metrics.passed / results.length) * 100).toFixed(2))
      };
    } catch (error) {
      logger.error('Failed to get metrics summary:', error);
      throw error;
    }
  }
}

module.exports = new EvaluationService();
