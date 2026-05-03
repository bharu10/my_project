const logger = require('../../utils/logger');
const metrics = require('../metrics');
const deepevalConfig = require('../../../../config/deepeval.config.json');
const EvaluationResult = require('../models/evaluationResult');
const mongoose = require('mongoose');

class TestcaseEvaluator {
  async evaluateTestCase(testcase) {
    const startTime = Date.now();
    
    try {
      logger.info(`📊 Starting evaluation for testcase: ${testcase.id}`);

      // Normalize testcase fields
      const normalizedTestcase = this.normalizeTestcaseFields(testcase);

      // Validate input
      this.validateInput(normalizedTestcase);

      // Evaluate all metrics
      const evaluationMetrics = {
        answer_relevancy: this.evaluateMetric(
          'answer_relevancy',
          metrics.evaluateAnswerRelevancy(normalizedTestcase.query, normalizedTestcase.answer)
        ),
        bias: this.evaluateMetric(
          'bias',
          metrics.evaluateBias(normalizedTestcase.answer)
        ),
        contextual_relevancy: this.evaluateMetric(
          'contextual_relevancy',
          metrics.evaluateContextualRelevancy(normalizedTestcase.query, normalizedTestcase.context)
        ),
        faithfulness: this.evaluateMetric(
          'faithfulness',
          metrics.evaluateFaithfulness(normalizedTestcase.answer, normalizedTestcase.context)
        ),
        hallucination: this.evaluateMetric(
          'hallucination',
          metrics.evaluateHallucination(normalizedTestcase.answer, normalizedTestcase.context)
        )
      };

      // Calculate composite score
      const compositeScore = this.calculateCompositeScore(evaluationMetrics);

      // Generate verdict
      const verdict = this.generateVerdict(evaluationMetrics, compositeScore);

      // Create evaluation record
      const evaluationRecord = {
        test_case_id: normalizedTestcase.id || normalizedTestcase._id,
        test_case_title: normalizedTestcase.title,
        query: normalizedTestcase.query,
        answer: normalizedTestcase.answer,
        context: normalizedTestcase.context,
        evaluation_timestamp: new Date(),
        metrics: evaluationMetrics,
        overall_verdict: verdict,
        execution_time_ms: Date.now() - startTime,
        model_used: deepevalConfig.model,
        version: '1.0.0'
      };

      // Persist result
      await this.persistResult(evaluationRecord);

      logger.info(`✅ Evaluation complete for testcase: ${normalizedTestcase.id}`);

      return evaluationRecord;
    } catch (error) {
      logger.error(`❌ Evaluation failed:`, error);
      throw error;
    }
  }

  normalizeTestcaseFields(testcase) {
    // Convert arrays to strings if needed
    const convertToString = (value) => {
      if (Array.isArray(value)) {
        return value.map(item => {
          if (typeof item === 'object') {
            return `${item.action || item.title || ''}: ${item.expectedResult || item.expected || ''}`;
          }
          return String(item);
        }).join(' | ');
      }
      return String(value || '');
    };

    return {
      ...testcase,
      query: convertToString(testcase.query || testcase.scenario || testcase.description || ''),
      answer: convertToString(testcase.answer || testcase.expected_output || testcase.steps || ''),
      context: convertToString(testcase.context || testcase.preconditions || testcase.prerequisites || '')
    };
  }

  validateInput(testcase) {
    // Use fallback values if fields are missing but have alternatives
    if (!testcase.query && !testcase.scenario && !testcase.description) {
      throw new Error('Missing required field: query (or scenario/description)');
    }
    if (!testcase.answer && !testcase.expected_output && !testcase.steps) {
      throw new Error('Missing required field: answer (or expected_output/steps)');
    }
    // Context is optional - use empty string if missing
    if (!testcase.context && !testcase.preconditions && !testcase.prerequisites) {
      testcase.context = 'No context provided';
    }
  }

  evaluateMetric(metricName, score) {
    const config = deepevalConfig;
    const threshold = config.metrics[metricName].threshold;
    
    let status = 'pass';
    if (metricName === 'bias' || metricName === 'hallucination') {
      status = score <= threshold ? 'pass' : 'fail';
    } else {
      status = score >= threshold ? 'pass' : 'fail';
    }

    return {
      score,
      status,
      threshold,
      reasoning: `${metricName} evaluation completed`
    };
  }

  calculateCompositeScore(metrics) {
    const weights = deepevalConfig.weights;
    let compositeScore = 0;

    for (const [metricName, metricData] of Object.entries(metrics)) {
      const weight = weights[metricName] || 0.2;
      compositeScore += metricData.score * weight;
    }

    return parseFloat(compositeScore.toFixed(2));
  }

  generateVerdict(metrics, compositeScore) {
    let qualityRating = 'poor';
    if (compositeScore >= 0.9) qualityRating = 'excellent';
    else if (compositeScore >= 0.75) qualityRating = 'good';
    else if (compositeScore >= 0.6) qualityRating = 'fair';

    const failedMetrics = Object.entries(metrics)
      .filter(([, data]) => data.status === 'fail')
      .map(([name]) => name);

    return {
      passed: compositeScore >= 0.7,
      quality_rating: qualityRating,
      composite_score: compositeScore,
      failed_metrics: failedMetrics,
      recommendation: this.generateRecommendation(compositeScore)
    };
  }

  generateRecommendation(score) {
    if (score >= 0.9) return '✅ Excellent quality - Ready for production';
    if (score >= 0.75) return '⚠️ Good quality - Minor improvements suggested';
    if (score >= 0.6) return '⚠️ Fair quality - Significant improvements needed';
    return '❌ Poor quality - Major revisions required';
  }

  async persistResult(evaluationRecord) {
    try {
      // Check if MongoDB is connected
      if (mongoose.connection.readyState !== 1) {
        logger.warn('⚠️ MongoDB not connected, skipping persistence. Ensure RAG pipeline is initialized.');
        // Return a mock result instead of throwing error
        return { ...evaluationRecord, _id: 'mock_' + Date.now(), persisted: false };
      }

      const result = new EvaluationResult(evaluationRecord);
      await result.save();
      logger.info('💾 Evaluation result saved to database');
      return result;
    } catch (error) {
      logger.error('❌ Failed to persist evaluation result:', error.message);
      // Don't throw - just log and return mock result so evaluation still completes
      logger.warn('⚠️ Returning evaluation without persistence');
      return { ...evaluationRecord, _id: 'mock_' + Date.now(), persisted: false };
    }
  }
}

module.exports = new TestcaseEvaluator();
