// src/utils/helpers.js
const { v4: uuidv4 } = require('uuid');

/**
 * Generate a unique test case ID
 * @param {number} index - Index of test case
 * @returns {string} Test case ID like TC_001, TC_002, etc.
 */
const generateTestCaseId = (index) => {
  return `TC_${String(index + 1).padStart(3, '0')}`;
};

/**
 * Parse acceptance criteria string into array
 * @param {string|array} criteria - Acceptance criteria
 * @returns {array} Parsed criteria array
 */
const parseAcceptanceCriteria = (criteria) => {
  if (Array.isArray(criteria)) {
    return criteria;
  }
  if (typeof criteria === 'string') {
    return criteria.split('\n').filter(c => c.trim());
  }
  return [];
};

/**
 * Calculate confidence score from multiple sources
 * @param {number} llmScore - LLM confidence score (0-100)
 * @param {number} ruleScore - Rule engine score (0-100)
 * @returns {number} Final confidence score (0-100)
 */
const calculateConfidenceScore = (llmScore, ruleScore) => {
  const weights = {
    llm: 0.5,
    rules: 0.5
  };
  const score = (llmScore * weights.llm) + (ruleScore * weights.rules);
  return Math.min(100, Math.max(0, Math.round(score * 10) / 10));
};

/**
 * Convert confidence score to star rating
 * @param {number} score - Confidence score (0-100)
 * @returns {number} Star rating (0-5)
 */
const scoreToStars = (score) => {
  return Math.round((score / 100) * 5 * 2) / 2;
};

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean}
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Generate random request ID
 * @returns {string} Request ID
 */
const generateRequestId = () => {
  return `req_${uuidv4()}`;
};

/**
 * Extract error message from various error types
 * @param {Error} error - Error object
 * @returns {string} Error message
 */
const getErrorMessage = (error) => {
  if (error.message) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unknown error occurred';
};

/**
 * Paginate results
 * @param {array} items - Items to paginate
 * @param {number} limit - Items per page
 * @param {number} offset - Page offset
 * @returns {object} Paginated result
 */
const paginate = (items, limit = 20, offset = 0) => {
  const total = items.length;
  const paginated = items.slice(offset, offset + limit);
  return {
    data: paginated,
    pagination: {
      limit,
      offset,
      total,
      hasMore: offset + limit < total
    }
  };
};

/**
 * Deep clone an object
 * @param {object} obj - Object to clone
 * @returns {object} Cloned object
 */
const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

module.exports = {
  generateTestCaseId,
  parseAcceptanceCriteria,
  calculateConfidenceScore,
  scoreToStars,
  isValidEmail,
  generateRequestId,
  getErrorMessage,
  paginate,
  deepClone
};
