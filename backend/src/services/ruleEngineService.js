// src/services/ruleEngineService.js
const logger = require('../utils/logger');

class RuleEngineService {
  /**
   * Validate test cases against rules
   */
  async validateTestCases(testCases, acceptanceCriteria) {
    try {
      const results = [];

      // Rule 1: AC Coverage
      const acCoverageResult = this.validateACCoverage(testCases, acceptanceCriteria);
      results.push(acCoverageResult);

      // Rule 2: Scenario Diversity
      const diversityResult = this.validateScenarioDiversity(testCases);
      results.push(diversityResult);

      // Rule 3: Step Completeness
      const stepsResult = this.validateStepCompleteness(testCases);
      results.push(stepsResult);

      // Rule 4: Duplicate Detection
      const duplicateResult = this.detectDuplicates(testCases);
      results.push(duplicateResult);

      logger.info(`Validation complete: ${results.length} rules checked`);
      return results;
    } catch (error) {
      logger.error('Rule engine error:', error);
      throw error;
    }
  }

  /**
   * Validate each AC has at least one test case
   */
  validateACCoverage(testCases, acceptanceCriteria) {
    const coverage = {};
    
    // Initialize coverage
    for (let i = 0; i < acceptanceCriteria.length; i++) {
      coverage[i] = 0;
    }

    // Count mappings
    testCases.forEach(tc => {
      if (tc.acceptanceCriteriaMapping) {
        tc.acceptanceCriteriaMapping.forEach(idx => {
          if (coverage.hasOwnProperty(idx)) {
            coverage[idx]++;
          }
        });
      }
    });

    // Check if all ACs covered
    const uncoveredACs = Object.entries(coverage)
      .filter(([_, count]) => count === 0)
      .map(([idx, _]) => parseInt(idx));

    return {
      ruleId: 'AC_COVERAGE',
      passed: uncoveredACs.length === 0,
      message: uncoveredACs.length === 0 
        ? 'All acceptance criteria covered'
        : `Uncovered ACs: ${uncoveredACs.join(', ')}`,
      severity: 'CRITICAL'
    };
  }

  /**
   * Validate scenario diversity
   */
  validateScenarioDiversity(testCases) {
    const scenarioTypes = { POSITIVE: 0, NEGATIVE: 0, EDGE: 0 };
    
    testCases.forEach(tc => {
      if (scenarioTypes.hasOwnProperty(tc.scenarioType)) {
        scenarioTypes[tc.scenarioType]++;
      }
    });

    const hasAll = scenarioTypes.POSITIVE > 0 && 
                   scenarioTypes.NEGATIVE > 0 && 
                   scenarioTypes.EDGE > 0;

    return {
      ruleId: 'SCENARIO_DIVERSITY',
      passed: hasAll,
      message: hasAll 
        ? 'Good scenario distribution'
        : `Missing scenarios: ${Object.entries(scenarioTypes)
            .filter(([_, count]) => count === 0)
            .map(([type, _]) => type)
            .join(', ')}`,
      severity: 'HIGH'
    };
  }

  /**
   * Validate step count per test case
   */
  validateStepCompleteness(testCases) {
    const issues = [];

    testCases.forEach((tc, idx) => {
      const stepCount = tc.steps ? tc.steps.length : 0;
      if (stepCount < 3) {
        issues.push(`TC ${idx + 1}: Only ${stepCount} steps (min 3)`);
      } else if (stepCount > 10) {
        issues.push(`TC ${idx + 1}: ${stepCount} steps (max 10)`);
      }
    });

    return {
      ruleId: 'STEP_COMPLETENESS',
      passed: issues.length === 0,
      message: issues.length === 0 
        ? 'All test cases have proper step count'
        : issues.join('; '),
      severity: 'MEDIUM'
    };
  }

  /**
   * Detect duplicate or similar test cases
   */
  detectDuplicates(testCases) {
    const duplicates = [];

    for (let i = 0; i < testCases.length; i++) {
      for (let j = i + 1; j < testCases.length; j++) {
        const similarity = this.calculateSimilarity(
          testCases[i].title,
          testCases[j].title
        );

        if (similarity > 0.85) {
          duplicates.push(`TC ${i + 1} vs TC ${j + 1} (${Math.round(similarity * 100)}%)`);
        }
      }
    }

    return {
      ruleId: 'DUPLICATE_REMOVAL',
      passed: duplicates.length === 0,
      message: duplicates.length === 0 
        ? 'No duplicate test cases found'
        : `Potential duplicates: ${duplicates.join('; ')}`,
      severity: 'MEDIUM'
    };
  }

  /**
   * Calculate string similarity (simple Levenshtein-like)
   */
  calculateSimilarity(str1, str2) {
    const s1 = str1.toLowerCase();
    const s2 = str2.toLowerCase();
    
    const longer = s1.length > s2.length ? s1 : s2;
    const shorter = s1.length > s2.length ? s2 : s1;

    if (longer.length === 0) return 1.0;

    const editDistance = this.getEditDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculate edit distance
   */
  getEditDistance(s1, s2) {
    const costs = [];
    for (let i = 0; i <= s1.length; i++) {
      let lastValue = i;
      for (let j = 0; j <= s2.length; j++) {
        if (i === 0) {
          costs[j] = j;
        } else if (j > 0) {
          let newValue = costs[j - 1];
          if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
          }
          costs[j - 1] = lastValue;
          lastValue = newValue;
        }
      }
      if (i > 0) costs[s2.length] = lastValue;
    }
    return costs[s2.length];
  }
}

module.exports = new RuleEngineService();
