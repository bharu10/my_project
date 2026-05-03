/**
 * DeepEval Module Exports
 * Centralizes all DeepEval functionality
 */

const deepevalConfig = require('./config/deepeval.config');
const metrics = require('./metrics');
const testcaseEvaluator = require('./evaluators/testcaseEvaluator');
const evaluationService = require('./services/evaluationService');
const EvaluationResult = require('./models/evaluationResult');
const evaluationRoutes = require('./routes/evaluationRoutes');

module.exports = {
  // Configuration
  config: deepevalConfig,

  // Metrics
  metrics,

  // Evaluators
  testcaseEvaluator,

  // Services
  evaluationService,

  // Models
  EvaluationResult,

  // Routes
  evaluationRoutes,

  // Initialize
  initialize: async () => {
    console.log('🚀 Initializing DeepEval Module...');
    console.log('✅ DeepEval Module initialized');
  }
};
