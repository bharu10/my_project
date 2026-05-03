// src/services/scoringService.js
const logger = require('../utils/logger');

class ScoringService {
  /**
   * Calculate confidence score from multiple factors
   */
  calculateConfidenceScore(testCase, validationResults) {
    try {
      // LLM Score (from response)
      const llmScore = testCase.confidenceScore || 80;

      // Rule Score from validation
      const ruleScore = this.calculateRuleScore(validationResults);

      // Weighted average
      const weights = {
        llm: 0.5,
        rules: 0.5
      };

      const finalScore = Math.min(100, Math.max(0,
        (llmScore * weights.llm) + (ruleScore * weights.rules)
      ));

      return Math.round(finalScore * 10) / 10;
    } catch (error) {
      logger.error('Confidence scoring error:', error);
      return 75; // Default fallback score
    }
  }

  /**
   * Calculate rule engine score
   */
  calculateRuleScore(validationResults) {
    if (!validationResults || validationResults.length === 0) {
      return 50;
    }

    const scores = {
      'AC_COVERAGE': { weight: 0.30, passed: false },
      'SCENARIO_DIVERSITY': { weight: 0.20, passed: false },
      'STEP_COMPLETENESS': { weight: 0.20, passed: false },
      'DUPLICATE_REMOVAL': { weight: 0.15, passed: false },
      'DATA_VALIDATION': { weight: 0.15, passed: false }
    };

    // Map validation results to scores
    validationResults.forEach(result => {
      if (scores[result.ruleId]) {
        scores[result.ruleId].passed = result.passed;
      }
    });

    // Calculate weighted score
    let totalScore = 0;
    let totalWeight = 0;

    Object.values(scores).forEach(rule => {
      const ruleScore = rule.passed ? 100 : 50;
      totalScore += ruleScore * rule.weight;
      totalWeight += rule.weight;
    });

    return totalWeight > 0 ? totalScore / totalWeight : 50;
  }

  /**
   * Convert score to confidence level rating
   */
  scoreToLevel(score) {
    if (score >= 90) return 'VERY_HIGH';
    if (score >= 75) return 'HIGH';
    if (score >= 60) return 'MEDIUM';
    if (score >= 40) return 'LOW';
    return 'VERY_LOW';
  }

  /**
   * Convert score to star rating
   */
  scoreToStars(score) {
    return Math.round((score / 100) * 5 * 2) / 2;
  }

  /**
   * Generate confidence report
   */
  generateConfidenceReport(testCases, validationResults) {
    try {
      const report = {
        totalTestCases: testCases.length,
        avgConfidenceScore: 0,
        confidenceDistribution: {
          veryHigh: 0,
          high: 0,
          medium: 0,
          low: 0,
          veryLow: 0
        },
        validationSummary: {},
        recommendations: []
      };

      let totalScore = 0;

      // Calculate per test case scores
      testCases.forEach(tc => {
        const score = this.calculateConfidenceScore(tc, validationResults);
        const level = this.scoreToLevel(score);
        
        report.confidenceDistribution[level.toLowerCase()] =
          (report.confidenceDistribution[level.toLowerCase()] || 0) + 1;
        
        totalScore += score;
      });

      report.avgConfidenceScore = testCases.length > 0 
        ? Math.round((totalScore / testCases.length) * 10) / 10
        : 0;

      // Map validation results
      validationResults.forEach(result => {
        report.validationSummary[result.ruleId] = {
          passed: result.passed,
          message: result.message,
          severity: result.severity
        };

        if (!result.passed) {
          report.recommendations.push({
            rule: result.ruleId,
            severity: result.severity,
            action: this.getRecommendation(result.ruleId, result.message)
          });
        }
      });

      return report;
    } catch (error) {
      logger.error('Report generation error:', error);
      throw error;
    }
  }

  /**
   * Get recommendation for failed rule
   */
  getRecommendation(ruleId, message) {
    const recommendations = {
      'AC_COVERAGE': 'Ensure all acceptance criteria have at least one test case',
      'SCENARIO_DIVERSITY': 'Include positive, negative, and edge case scenarios',
      'STEP_COMPLETENESS': 'Keep test case steps between 3-10 steps per case',
      'DUPLICATE_REMOVAL': 'Review and remove or merge similar test cases',
      'DATA_VALIDATION': 'Ensure test data is realistic and valid'
    };

    return recommendations[ruleId] || 'Review and improve test case quality';
  }
}

module.exports = new ScoringService();
