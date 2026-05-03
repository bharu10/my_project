require('dotenv').config();
const logger = require('../../utils/logger');

class DeepEvalConfig {
  constructor() {
    this.apiKey = process.env.DEEPEVAL_API_KEY || 'test-key';
    this.model = process.env.DEEPEVAL_MODEL || 'gpt-4';
    this.enableCaching = process.env.DEEPEVAL_ENABLE_CACHING !== 'false';
    this.cacheTTL = parseInt(process.env.DEEPEVAL_CACHE_TTL) || 3600;
    this.timeout = parseInt(process.env.EVALUATION_TIMEOUT_MS) || 60000;
    
    // Thresholds
    this.thresholds = {
      answer_relevancy: parseFloat(process.env.ANSWER_RELEVANCY_THRESHOLD) || 0.70,
      bias: parseFloat(process.env.BIAS_MAX_THRESHOLD) || 0.20,
      contextual_relevancy: parseFloat(process.env.CONTEXTUAL_RELEVANCY_THRESHOLD) || 0.75,
      faithfulness: parseFloat(process.env.FAITHFULNESS_THRESHOLD) || 0.80,
      hallucination: parseFloat(process.env.HALLUCINATION_MAX_THRESHOLD) || 0.15
    };
    
    // Weights for composite score
    this.weights = {
      answer_relevancy: 0.25,
      bias: 0.20,
      contextual_relevancy: 0.20,
      faithfulness: 0.20,
      hallucination: 0.15
    };
  }

  getThreshold(metricName) {
    return this.thresholds[metricName] || 0.7;
  }

  getConfig() {
    return {
      apiKey: this.apiKey,
      model: this.model,
      enableCaching: this.enableCaching,
      thresholds: this.thresholds,
      weights: this.weights
    };
  }
}

module.exports = new DeepEvalConfig();
