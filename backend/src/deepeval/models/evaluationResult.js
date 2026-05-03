const mongoose = require('mongoose');

const metricScoreSchema = new mongoose.Schema({
  score: { type: Number, min: 0, max: 1, required: true },
  status: { 
    type: String, 
    enum: ['pass', 'fail', 'warning'], 
    default: 'pass' 
  },
  reasoning: String,
  threshold: Number
}, { _id: false });

const evaluationResultSchema = new mongoose.Schema({
  test_case_id: { type: String, required: true, index: true },
  test_case_title: String,
  query: String,
  answer: String,
  context: String,
  
  evaluation_timestamp: { type: Date, default: Date.now, index: true },
  
  metrics: {
    answer_relevancy: metricScoreSchema,
    bias: metricScoreSchema,
    contextual_relevancy: metricScoreSchema,
    faithfulness: metricScoreSchema,
    hallucination: metricScoreSchema
  },
  
  overall_verdict: {
    passed: Boolean,
    quality_rating: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor'],
    },
    composite_score: { type: Number, min: 0, max: 1 },
    failed_metrics: [String],
    recommendation: String
  },
  
  execution_time_ms: Number,
  model_used: String,
  version: { type: String, default: '1.0.0' },
  
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }
});

evaluationResultSchema.index({ test_case_id: 1, evaluation_timestamp: -1 });
evaluationResultSchema.index({ evaluation_timestamp: -1 });

const EvaluationResult = mongoose.model('EvaluationResult', evaluationResultSchema, 'evaluation_results');

module.exports = EvaluationResult;
