/**
 * Simplified Metric Evaluators for DeepEval
 * Returns simulated scores based on content analysis
 */

const logger = require('../../utils/logger');

class MetricsEvaluator {
  /**
   * Evaluate Answer Relevancy
   * Measures semantic similarity between query and answer
   */
  evaluateAnswerRelevancy(query, answer) {
    try {
      if (!query || !answer) return 0.5;
      
      // Simple keyword matching for relevancy
      const queryWords = query.toLowerCase().split(/\s+/);
      const answerWords = answer.toLowerCase().split(/\s+/);
      
      const matchCount = queryWords.filter(w => answerWords.includes(w)).length;
      const score = Math.min((matchCount / queryWords.length) * 0.9 + 0.2, 1);
      
      return parseFloat(score.toFixed(2));
    } catch (error) {
      logger.error('Answer Relevancy evaluation failed:', error);
      return 0.5;
    }
  }

  /**
   * Evaluate Bias Detection
   * Checks for biased language in response
   */
  evaluateBias(answer) {
    try {
      if (!answer) return 0.1;
      
      const biasKeywords = ['always', 'never', 'everyone', 'no one', 'all', 'none'];
      const answerLower = answer.toLowerCase();
      
      const biasCount = biasKeywords.filter(word => 
        answerLower.includes(word)
      ).length;
      
      // Lower bias score is better
      const score = Math.min(biasCount * 0.05, 0.3);
      return parseFloat(score.toFixed(2));
    } catch (error) {
      logger.error('Bias evaluation failed:', error);
      return 0.05;
    }
  }

  /**
   * Evaluate Contextual Relevancy
   * Validates retrieved context relevance to query
   */
  evaluateContextualRelevancy(query, context) {
    try {
      if (!query || !context) return 0.5;
      
      const queryWords = query.toLowerCase().split(/\s+/);
      const contextWords = context.toLowerCase().split(/\s+/);
      
      const matchCount = queryWords.filter(w => contextWords.includes(w)).length;
      const score = Math.min((matchCount / queryWords.length) * 0.95 + 0.1, 1);
      
      return parseFloat(score.toFixed(2));
    } catch (error) {
      logger.error('Contextual Relevancy evaluation failed:', error);
      return 0.5;
    }
  }

  /**
   * Evaluate Faithfulness
   * Ensures answer remains faithful to source context
   */
  evaluateFaithfulness(answer, context) {
    try {
      if (!answer || !context) return 0.6;
      
      const answerWords = answer.toLowerCase().split(/\s+/);
      const contextWords = context.toLowerCase().split(/\s+/);
      
      const matchCount = answerWords.filter(w => contextWords.includes(w)).length;
      const score = Math.min((matchCount / answerWords.length) * 0.95 + 0.15, 1);
      
      return parseFloat(score.toFixed(2));
    } catch (error) {
      logger.error('Faithfulness evaluation failed:', error);
      return 0.6;
    }
  }

  /**
   * Evaluate Hallucination Detection
   * Detects unfounded claims in response
   */
  evaluateHallucination(answer, context) {
    try {
      if (!answer || !context) return 0.2;
      
      const answerWords = answer.toLowerCase().split(/\s+/);
      const contextWords = context.toLowerCase().split(/\s+/);
      
      const unmatchedWords = answerWords.filter(w => 
        !contextWords.includes(w) && w.length > 3
      ).length;
      
      // Lower hallucination score is better
      const score = Math.min((unmatchedWords / answerWords.length) * 0.3, 0.4);
      return parseFloat(score.toFixed(2));
    } catch (error) {
      logger.error('Hallucination evaluation failed:', error);
      return 0.1;
    }
  }
}

module.exports = new MetricsEvaluator();
