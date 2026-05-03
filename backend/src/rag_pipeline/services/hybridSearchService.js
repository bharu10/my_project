const vectorSearchService = require('./vectorSearchService');
const bm25KeywordSearchService = require('./bm25KeywordSearchService');
const logger = require('../../utils/logger');

/**
 * Hybrid Search Service for RAG Pipeline
 * Combines vector similarity and keyword-based search results
 */

class HybridSearchService {
  /**
   * Perform hybrid search combining vector and keyword results
   * @param {string} query - Search query
   * @param {Object} searchTerms - Structured search terms
   * @param {Object} options - Search options
   * @returns {Array} - Combined and reranked results
   */
  async search(query, searchTerms, options = {}) {
    const {
      limit = 20,
      vectorWeight = 0.7,
      keywordWeight = 0.3,
      filters = {},
      includeMetadata = true,
    } = options;

    try {
      logger.debug(`Hybrid search for query: "${query.substring(0, 100)}..."`);

      // Perform both searches in parallel
      const [vectorResults, keywordResults] = await Promise.all([
        this.performVectorSearch(query, searchTerms, { ...options, limit: limit * 2 }),
        this.performKeywordSearch(query, searchTerms, { ...options, limit: limit * 2 }),
      ]);

      // Combine and deduplicate results
      const combinedResults = this.combineResults(
        vectorResults,
        keywordResults,
        vectorWeight,
        keywordWeight
      );

      // Sort by combined score and limit
      const finalResults = combinedResults
        .sort((a, b) => b.combinedScore - a.combinedScore)
        .slice(0, limit);

      logger.debug(`Hybrid search returned ${finalResults.length} results`);

      return finalResults;

    } catch (error) {
      logger.error('Error in hybrid search:', error);
      throw error;
    }
  }

  /**
   * Perform vector search with query preprocessing
   * @param {string} query - Search query
   * @param {Object} searchTerms - Search terms object
   * @param {Object} options - Search options
   * @returns {Array} - Vector search results
   */
  async performVectorSearch(query, searchTerms, options) {
    try {
      // Use semantic query for vector search
      const semanticQuery = searchTerms.semantic || query;

      const results = await vectorSearchService.searchByText(semanticQuery, {
        ...options,
        filters: { ...options.filters, ...searchTerms.filters },
      });

      // Mark results as from vector search
      return results.map(result => ({
        ...result,
        source: 'vector',
        vectorScore: result.score,
        keywordScore: 0,
      }));

    } catch (error) {
      logger.error('Error in vector search component:', error);
      return [];
    }
  }

  /**
   * Perform keyword search with query preprocessing
   * @param {string} query - Search query
   * @param {Object} searchTerms - Search terms object
   * @param {Object} options - Search options
   * @returns {Array} - Keyword search results
   */
  async performKeywordSearch(query, searchTerms, options) {
    try {
      // Use keywords for BM25 search
      const keywordQuery = searchTerms.keywords ?
        searchTerms.keywords.join(' ') :
        query;

      const results = await bm25KeywordSearchService.search(keywordQuery, {
        ...options,
        filters: { ...options.filters, ...searchTerms.filters },
      });

      // Mark results as from keyword search
      return results.map(result => ({
        ...result,
        source: 'keyword',
        vectorScore: 0,
        keywordScore: result.score,
      }));

    } catch (error) {
      logger.error('Error in keyword search component:', error);
      return [];
    }
  }

  /**
   * Combine and deduplicate results from vector and keyword search
   * @param {Array} vectorResults - Results from vector search
   * @param {Array} keywordResults - Results from keyword search
   * @param {number} vectorWeight - Weight for vector scores
   * @param {number} keywordWeight - Weight for keyword scores
   * @returns {Array} - Combined results
   */
  combineResults(vectorResults, keywordResults, vectorWeight, keywordWeight) {
    const resultMap = new Map();

    // Add vector results
    vectorResults.forEach(result => {
      const docId = result.document.id;
      resultMap.set(docId, {
        ...result,
        combinedScore: result.vectorScore * vectorWeight,
        sources: ['vector'],
      });
    });

    // Add or merge keyword results
    keywordResults.forEach(result => {
      const docId = result.document.id;

      if (resultMap.has(docId)) {
        // Merge with existing result
        const existing = resultMap.get(docId);
        existing.keywordScore = result.keywordScore;
        existing.combinedScore += result.keywordScore * keywordWeight;
        existing.sources.push('keyword');

        // Combine metadata
        existing.metadata = {
          ...existing.metadata,
          ...result.metadata,
        };

      } else {
        // Add new result
        resultMap.set(docId, {
          ...result,
          combinedScore: result.keywordScore * keywordWeight,
          sources: ['keyword'],
        });
      }
    });

    return Array.from(resultMap.values());
  }

  /**
   * Advanced hybrid search with reciprocal rank fusion
   * @param {string} query - Search query
   * @param {Object} searchTerms - Search terms
   * @param {Object} options - Search options
   * @returns {Array} - RRF combined results
   */
  async searchWithRRF(query, searchTerms, options = {}) {
    const { limit = 20, rrfK = 60 } = options;

    try {
      logger.debug(`RRF hybrid search for query: "${query.substring(0, 100)}..."`);

      // Get results from both systems
      const [vectorResults, keywordResults] = await Promise.all([
        this.performVectorSearch(query, searchTerms, { ...options, limit: limit * 3 }),
        this.performKeywordSearch(query, searchTerms, { ...options, limit: limit * 3 }),
      ]);

      // Apply reciprocal rank fusion
      const rrfResults = this.applyReciprocalRankFusion(
        vectorResults,
        keywordResults,
        rrfK
      );

      // Sort by RRF score and limit
      const finalResults = rrfResults
        .sort((a, b) => b.rrfScore - a.rrfScore)
        .slice(0, limit);

      logger.debug(`RRF search returned ${finalResults.length} results`);

      return finalResults;

    } catch (error) {
      logger.error('Error in RRF hybrid search:', error);
      throw error;
    }
  }

  /**
   * Apply Reciprocal Rank Fusion to combine rankings
   * @param {Array} list1 - First ranked list
   * @param {Array} list2 - Second ranked list
   * @param {number} k - RRF parameter (typically 60)
   * @returns {Array} - Combined results with RRF scores
   */
  applyReciprocalRankFusion(list1, list2, k = 60) {
    const docScores = new Map();

    // Process first list
    list1.forEach((item, rank) => {
      const docId = item.document.id;
      const score = 1 / (k + rank + 1);
      docScores.set(docId, {
        item,
        rrfScore: score,
        ranks: { list1: rank + 1, list2: null },
      });
    });

    // Process second list
    list2.forEach((item, rank) => {
      const docId = item.document.id;
      const existing = docScores.get(docId);

      if (existing) {
        existing.rrfScore += 1 / (k + rank + 1);
        existing.ranks.list2 = rank + 1;
      } else {
        docScores.set(docId, {
          item,
          rrfScore: 1 / (k + rank + 1),
          ranks: { list1: null, list2: rank + 1 },
        });
      }
    });

    // Convert to array and add metadata
    return Array.from(docScores.entries()).map(([docId, data]) => ({
      ...data.item,
      rrfScore: data.rrfScore,
      ranks: data.ranks,
      sources: [
        ...(data.ranks.list1 ? ['vector'] : []),
        ...(data.ranks.list2 ? ['keyword'] : []),
      ],
    }));
  }

  /**
   * Search with adaptive weighting based on query characteristics
   * @param {string} query - Search query
   * @param {Object} searchTerms - Search terms
   * @param {Object} options - Search options
   * @returns {Array} - Results with adaptive weighting
   */
  async adaptiveSearch(query, searchTerms, options = {}) {
    // Analyze query to determine optimal weights
    const queryAnalysis = this.analyzeQueryForWeighting(query, searchTerms);

    const adaptiveOptions = {
      ...options,
      vectorWeight: queryAnalysis.vectorWeight,
      keywordWeight: queryAnalysis.keywordWeight,
    };

    logger.debug(`Adaptive search with weights - Vector: ${queryAnalysis.vectorWeight}, Keyword: ${queryAnalysis.keywordWeight}`);

    return this.search(query, searchTerms, adaptiveOptions);
  }

  /**
   * Analyze query to determine optimal search weights
   * @param {string} query - Search query
   * @param {Object} searchTerms - Search terms
   * @returns {Object} - Weight recommendations
   */
  analyzeQueryForWeighting(query, searchTerms) {
    const queryLower = query.toLowerCase();

    // Favor keyword search for specific technical terms
    const technicalIndicators = ['api', 'endpoint', 'database', 'function', 'method', 'class'];
    const hasTechnicalTerms = technicalIndicators.some(term => queryLower.includes(term));

    // Favor vector search for natural language questions
    const questionIndicators = ['how', 'what', 'why', 'when', 'where', 'which'];
    const isQuestion = questionIndicators.some(term => queryLower.includes(term));

    // Favor vector search for longer, descriptive queries
    const isDescriptive = query.split(' ').length > 10;

    let vectorWeight = 0.7;
    let keywordWeight = 0.3;

    if (hasTechnicalTerms) {
      vectorWeight = 0.4;
      keywordWeight = 0.6;
    } else if (isQuestion || isDescriptive) {
      vectorWeight = 0.8;
      keywordWeight = 0.2;
    }

    return { vectorWeight, keywordWeight };
  }

  /**
   * Get search performance statistics
   * @returns {Object} - Performance stats
   */
  async getSearchStats() {
    try {
      const [vectorStats, keywordStats] = await Promise.all([
        vectorSearchService.getSearchStats(),
        bm25KeywordSearchService.getIndexStats(),
      ]);

      return {
        vectorSearch: vectorStats,
        keywordSearch: keywordStats,
        hybridReady: vectorStats.documentsWithEmbeddings > 0 && keywordStats.isBuilt,
      };

    } catch (error) {
      logger.error('Error getting hybrid search stats:', error);
      throw error;
    }
  }
}

module.exports = new HybridSearchService();