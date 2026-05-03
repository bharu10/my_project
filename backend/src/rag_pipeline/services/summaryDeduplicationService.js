const logger = require('../../utils/logger');

/**
 * Summary & Deduplication Service for RAG Pipeline
 * Consolidates search results, removes duplicates, and prepares context
 */

class SummaryDeduplicationService {
  /**
   * Process and deduplicate search results
   * @param {Array} results - Search results to process
   * @param {Object} options - Processing options
   * @returns {Object} - Processed results with summary
   */
  async processResults(results, options = {}) {
    const {
      maxResults = 10,
      deduplicationThreshold = 0.85,
      summaryLength = 500,
      includeMetadata = true,
    } = options;

    try {
      logger.debug(`Processing ${results.length} results for deduplication`);

      if (results.length === 0) {
        return {
          results: [],
          summary: 'No relevant results found.',
          stats: { total: 0, deduplicated: 0, final: 0 },
        };
      }

      // Remove duplicates
      const deduplicatedResults = this.removeDuplicates(results, deduplicationThreshold);

      // Sort by score and limit
      const sortedResults = deduplicatedResults
        .sort((a, b) => b.finalScore - a.finalScore)
        .slice(0, maxResults);

      // Generate summary
      const summary = this.generateSummary(sortedResults, summaryLength);

      // Prepare final results
      const finalResults = sortedResults.map(result => ({
        document: includeMetadata ? result.document : { id: result.document.id },
        score: result.finalScore,
        metadata: result.metadata,
        sources: result.sources || [],
      }));

      const stats = {
        total: results.length,
        deduplicated: results.length - deduplicatedResults.length,
        final: finalResults.length,
      };

      logger.debug(`Processing completed: ${stats.final} final results`);

      return {
        results: finalResults,
        summary,
        stats,
      };

    } catch (error) {
      logger.error('Error processing results:', error);
      throw error;
    }
  }

  /**
   * Remove duplicate or very similar results
   * @param {Array} results - Results to deduplicate
   * @param {number} threshold - Similarity threshold (0-1)
   * @returns {Array} - Deduplicated results
   */
  removeDuplicates(results, threshold) {
    const uniqueResults = [];
    const seen = new Set();

    for (const result of results) {
      const signature = this.generateResultSignature(result);

      // Check if we've seen this signature
      if (seen.has(signature)) {
        continue;
      }

      // Check similarity with existing results
      let isDuplicate = false;
      for (const existing of uniqueResults) {
        const similarity = this.calculateResultSimilarity(result, existing);
        if (similarity >= threshold) {
          isDuplicate = true;
          break;
        }
      }

      if (!isDuplicate) {
        uniqueResults.push(result);
        seen.add(signature);
      }
    }

    return uniqueResults;
  }

  /**
   * Generate a signature for result deduplication
   * @param {Object} result - Search result
   * @returns {string} - Result signature
   */
  generateResultSignature(result) {
    // Use document ID as primary signature
    if (result.document && result.document.id) {
      return result.document.id;
    }

    // Fallback to content hash
    const content = result.document?.content || result.document?.title || '';
    return this.simpleHash(content.substring(0, 100));
  }

  /**
   * Calculate similarity between two results
   * @param {Object} result1 - First result
   * @param {Object} result2 - Second result
   * @returns {number} - Similarity score (0-1)
   */
  calculateResultSimilarity(result1, result2) {
    // Exact ID match
    if (result1.document?.id === result2.document?.id) {
      return 1.0;
    }

    // Title similarity
    const title1 = (result1.document?.title || '').toLowerCase();
    const title2 = (result2.document?.title || '').toLowerCase();

    if (title1 && title2) {
      const titleSimilarity = this.calculateTextSimilarity(title1, title2);
      if (titleSimilarity > 0.9) {
        return 0.9; // High similarity for title matches
      }
    }

    // Content similarity (more expensive, so limit length)
    const content1 = (result1.document?.content || '').substring(0, 500).toLowerCase();
    const content2 = (result2.document?.content || '').substring(0, 500).toLowerCase();

    if (content1 && content2) {
      return this.calculateTextSimilarity(content1, content2);
    }

    return 0.0;
  }

  /**
   * Calculate text similarity using Jaccard similarity
   * @param {string} text1 - First text
   * @param {string} text2 - Second text
   * @returns {number} - Similarity score (0-1)
   */
  calculateTextSimilarity(text1, text2) {
    const words1 = new Set(text1.split(/\s+/).filter(word => word.length > 2));
    const words2 = new Set(text2.split(/\s+/).filter(word => word.length > 2));

    const intersection = new Set([...words1].filter(word => words2.has(word)));
    const union = new Set([...words1, ...words2]);

    return intersection.size / union.size;
  }

  /**
   * Generate a summary of the results
   * @param {Array} results - Final results
   * @param {number} maxLength - Maximum summary length
   * @returns {string} - Results summary
   */
  generateSummary(results, maxLength) {
    if (results.length === 0) {
      return 'No relevant results found for the query.';
    }

    const summaryParts = [];

    // Add overview
    summaryParts.push(`Found ${results.length} relevant result${results.length !== 1 ? 's' : ''}.`);

    // Add top results summary
    const topResults = results.slice(0, 3);
    topResults.forEach((result, index) => {
      const title = result.document.title || 'Untitled';
      const type = result.document.type || 'document';
      const domain = result.document.domain || 'general';
      const score = Math.round(result.score * 100) / 100;

      summaryParts.push(`${index + 1}. ${title} (${type}, ${domain}) - Score: ${score}`);
    });

    // Add domain breakdown
    const domainCounts = this.getDomainBreakdown(results);
    if (Object.keys(domainCounts).length > 1) {
      const domainSummary = Object.entries(domainCounts)
        .map(([domain, count]) => `${domain}: ${count}`)
        .join(', ');
      summaryParts.push(`Domain breakdown: ${domainSummary}`);
    }

    const fullSummary = summaryParts.join(' ');

    // Truncate if too long
    if (fullSummary.length > maxLength) {
      return fullSummary.substring(0, maxLength - 3) + '...';
    }

    return fullSummary;
  }

  /**
   * Get breakdown of results by domain
   * @param {Array} results - Results to analyze
   * @returns {Object} - Domain counts
   */
  getDomainBreakdown(results) {
    const counts = {};

    results.forEach(result => {
      const domain = result.document.domain || 'unknown';
      counts[domain] = (counts[domain] || 0) + 1;
    });

    return counts;
  }

  /**
   * Prepare context for LLM generation
   * @param {Array} results - Processed results
   * @param {Object} options - Context preparation options
   * @returns {Object} - Context object
   */
  prepareContext(results, options = {}) {
    const {
      maxTokens = 2000,
      includeTitles = true,
      includeContent = true,
      contextFormat = 'structured',
    } = options;

    try {
      const contextItems = [];

      for (const result of results) {
        const item = {
          id: result.document.id,
          title: result.document.title,
          score: result.score,
        };

        if (includeContent && result.document.content) {
          // Truncate content to fit token limit
          const maxContentLength = Math.floor(maxTokens / results.length / 4); // Rough token estimation
          item.content = result.document.content.substring(0, maxContentLength);
        }

        if (result.document.testCaseData) {
          item.testCase = result.document.testCaseData;
        }

        contextItems.push(item);
      }

      return {
        format: contextFormat,
        items: contextItems,
        totalItems: contextItems.length,
        estimatedTokens: this.estimateTokens(contextItems),
      };

    } catch (error) {
      logger.error('Error preparing context:', error);
      return {
        format: contextFormat,
        items: [],
        totalItems: 0,
        estimatedTokens: 0,
        error: error.message,
      };
    }
  }

  /**
   * Estimate token count for context
   * @param {Array} contextItems - Context items
   * @returns {number} - Estimated token count
   */
  estimateTokens(contextItems) {
    // Rough estimation: 1 token ≈ 4 characters
    const totalChars = contextItems.reduce((sum, item) => {
      let chars = (item.title || '').length + (item.content || '').length;
      if (item.testCase) {
        chars += JSON.stringify(item.testCase).length;
      }
      return sum + chars;
    }, 0);

    return Math.ceil(totalChars / 4);
  }

  /**
   * Simple hash function for signatures
   * @param {string} str - String to hash
   * @returns {string} - Hash string
   */
  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString();
  }

  /**
   * Get processing statistics
   * @param {Object} stats - Processing stats
   * @returns {Object} - Enhanced statistics
   */
  getProcessingStats(stats) {
    return {
      ...stats,
      deduplicationRate: stats.total > 0 ? (stats.deduplicated / stats.total) * 100 : 0,
      retentionRate: stats.total > 0 ? (stats.final / stats.total) * 100 : 0,
    };
  }
}

module.exports = new SummaryDeduplicationService();