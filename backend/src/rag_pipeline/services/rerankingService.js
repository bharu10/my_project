const logger = require('../../utils/logger');

/**
 * Reranking Service for RAG Pipeline
 * Handles result reranking and filtering
 */

class RerankingService {
  constructor() {
    const llmProvider = process.env.LLM_PROVIDER || 'groq';
    if (llmProvider === 'groq') {
      logger.info('✓ Reranking service initialized with rule-based ranking mode');
    }
    this.llmProvider = llmProvider;
    this.openai = null; // OpenAI not configured with GROQ - will use fallback
  }

  /**
   * Rerank search results using multiple criteria
   * @param {Array} results - Search results to rerank
   * @param {string} query - Original query
   * @param {Object} options - Reranking options
   * @returns {Array} - Reranked results
   */
  async rerank(results, query, options = {}) {
    const {
      limit = 10,
      useCrossEncoder = false,
      diversityPenalty = 0.1,
      qualityWeight = 0.3,
      relevanceWeight = 0.7,
    } = options;

    try {
      logger.debug(`Reranking ${results.length} results for query: "${query.substring(0, 50)}..."`);

      if (results.length === 0) {
        return [];
      }

      let rerankedResults = [...results];

      // Apply cross-encoder reranking if enabled
      if (useCrossEncoder) {
        rerankedResults = await this.crossEncoderRerank(rerankedResults, query);
      }

      // Apply rule-based reranking
      rerankedResults = this.ruleBasedRerank(rerankedResults, query, {
        diversityPenalty,
        qualityWeight,
        relevanceWeight,
      });

      // Apply diversity penalty
      if (diversityPenalty > 0) {
        rerankedResults = this.applyDiversityPenalty(rerankedResults, diversityPenalty);
      }

      // Sort by final score and limit
      const finalResults = rerankedResults
        .sort((a, b) => b.finalScore - a.finalScore)
        .slice(0, limit);

      logger.debug(`Reranking completed, returning top ${finalResults.length} results`);

      return finalResults;

    } catch (error) {
      logger.error('Error in reranking:', error);
      // Return original results if reranking fails
      return results.slice(0, limit);
    }
  }

  /**
   * Cross-encoder reranking using OpenAI
   * @param {Array} results - Results to rerank
   * @param {string} query - Query string
   * @returns {Array} - Reranked results with cross-encoder scores
   */
  async crossEncoderRerank(results, query) {
    if (!this.openai) {
      logger.debug('OpenAI not available, skipping cross-encoder reranking');
      return results;
    }

    try {
      logger.debug('Applying cross-encoder reranking');

      // ... existing code ...
      const pairs = results.map(result => ({
        query,
        document: result.document.content || result.document.title,
        originalResult: result,
      }));

      // Batch process in groups of 10 to avoid rate limits
      const batchSize = 10;
      const rerankedResults = [];

      for (let i = 0; i < pairs.length; i += batchSize) {
        const batch = pairs.slice(i, i + batchSize);

        const crossEncoderScores = await this.batchCrossEncoderScoring(batch);

        // Combine with original results
        batch.forEach((pair, index) => {
          rerankedResults.push({
            ...pair.originalResult,
            crossEncoderScore: crossEncoderScores[index],
          });
        });

        // Small delay between batches
        if (i + batchSize < pairs.length) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      return rerankedResults;

    } catch (error) {
      logger.error('Error in cross-encoder reranking:', error);
      // Return original results if cross-encoder fails
      return results;
    }
  }

  /**
   * Batch cross-encoder scoring
   * @param {Array} pairs - Query-document pairs
   * @returns {Array<number>} - Relevance scores
   */
  async batchCrossEncoderScoring(pairs) {
    const prompts = pairs.map(pair =>
      `Query: ${pair.query}\nDocument: ${pair.document.substring(0, 1000)}\n\nRate the relevance of this document to the query on a scale of 0-10, where 10 is perfectly relevant and 0 is completely irrelevant. Consider semantic meaning, not just keyword matching. Respond with only a number.`
    );

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: prompts.map(prompt => ({ role: 'user', content: prompt })),
        temperature: 0.1,
        max_tokens: 10,
      });

      return response.choices.map(choice => {
        const score = parseFloat(choice.message.content.trim());
        return isNaN(score) ? 0 : Math.max(0, Math.min(10, score)) / 10; // Normalize to 0-1
      });

    } catch (error) {
      logger.error('Error in batch cross-encoder scoring:', error);
      return new Array(pairs.length).fill(0.5); // Default score
    }
  }

  /**
   * Rule-based reranking with multiple scoring factors
   * @param {Array} results - Results to rerank
   * @param {string} query - Query string
   * @param {Object} weights - Scoring weights
   * @returns {Array} - Reranked results with rule-based scores
   */
  ruleBasedRerank(results, query, weights) {
    const { qualityWeight, relevanceWeight } = weights;

    return results.map(result => {
      const qualityScore = this.calculateQualityScore(result);
      const relevanceScore = this.calculateRelevanceScore(result, query);

      const finalScore = (qualityScore * qualityWeight) + (relevanceScore * relevanceWeight);

      return {
        ...result,
        qualityScore,
        relevanceScore,
        finalScore,
      };
    });
  }

  /**
   * Calculate quality score based on document metadata
   * @param {Object} result - Search result
   * @returns {number} - Quality score (0-1)
   */
  calculateQualityScore(result) {
    let score = 0.5; // Base score

    // Quality score from document
    if (result.document.qualityScore) {
      score += (result.document.qualityScore / 100) * 0.3;
    }

    // Type preference (test cases are generally higher quality for our use case)
    if (result.document.type === 'test_case') {
      score += 0.2;
    }

    // Recency bonus (newer documents slightly preferred)
    if (result.document.createdAt) {
      const ageInDays = (Date.now() - new Date(result.document.createdAt)) / (1000 * 60 * 60 * 24);
      if (ageInDays < 30) {
        score += 0.1;
      }
    }

    // Usage bonus (frequently retrieved documents)
    if (result.metadata && result.metadata.usageCount > 10) {
      score += 0.1;
    }

    return Math.min(1, score);
  }

  /**
   * Calculate relevance score based on content analysis
   * @param {Object} result - Search result
   * @param {string} query - Query string
   * @returns {number} - Relevance score (0-1)
   */
  calculateRelevanceScore(result, query) {
    const content = (result.document.content || '').toLowerCase();
    const title = (result.document.title || '').toLowerCase();
    const queryLower = query.toLowerCase();

    let score = 0;

    // Exact title match
    if (title.includes(queryLower)) {
      score += 0.4;
    }

    // Query terms in title
    const queryTerms = queryLower.split(/\s+/);
    const titleMatches = queryTerms.filter(term => title.includes(term)).length;
    score += (titleMatches / queryTerms.length) * 0.3;

    // Query terms in content
    const contentMatches = queryTerms.filter(term => content.includes(term)).length;
    score += (contentMatches / queryTerms.length) * 0.2;

    // Semantic relevance (basic - can be enhanced)
    if (result.score && typeof result.score === 'number') {
      score += result.score * 0.1;
    }

    return Math.min(1, score);
  }

  /**
   * Apply diversity penalty to prevent similar results from dominating
   * @param {Array} results - Results to diversify
   * @param {number} penalty - Diversity penalty factor
   * @returns {Array} - Diversified results
   */
  applyDiversityPenalty(results, penalty) {
    const seenDomains = new Set();
    const seenTypes = new Set();

    return results.map(result => {
      let diversityPenalty = 0;

      // Penalize repeated domains
      if (seenDomains.has(result.document.domain)) {
        diversityPenalty += penalty;
      } else {
        seenDomains.add(result.document.domain);
      }

      // Penalize repeated types
      if (seenTypes.has(result.document.type)) {
        diversityPenalty += penalty * 0.5;
      } else {
        seenTypes.add(result.document.type);
      }

      return {
        ...result,
        finalScore: Math.max(0, result.finalScore - diversityPenalty),
      };
    });
  }

  /**
   * Rerank with custom scoring function
   * @param {Array} results - Results to rerank
   * @param {Function} scoringFunction - Custom scoring function
   * @param {Object} options - Options
   * @returns {Array} - Reranked results
   */
  customRerank(results, scoringFunction, options = {}) {
    try {
      const reranked = results.map(result => ({
        ...result,
        finalScore: scoringFunction(result, options),
      }));

      return reranked.sort((a, b) => b.finalScore - a.finalScore);

    } catch (error) {
      logger.error('Error in custom reranking:', error);
      return results;
    }
  }

  /**
   * Get reranking statistics
   * @param {Array} originalResults - Original results
   * @param {Array} rerankedResults - Reranked results
   * @returns {Object} - Statistics
   */
  getRerankingStats(originalResults, rerankedResults) {
    if (originalResults.length === 0 || rerankedResults.length === 0) {
      return {};
    }

    // Calculate rank changes
    const rankChanges = rerankedResults.map((result, newIndex) => {
      const oldIndex = originalResults.findIndex(r => r.document.id === result.document.id);
      return oldIndex - newIndex;
    });

    const avgRankChange = rankChanges.reduce((sum, change) => sum + change, 0) / rankChanges.length;

    // Top result stability
    const topResultStable = originalResults[0]?.document.id === rerankedResults[0]?.document.id;

    return {
      totalResults: rerankedResults.length,
      averageRankChange: avgRankChange,
      topResultStable,
      rankChanges: rankChanges,
    };
  }
}

module.exports = new RerankingService();