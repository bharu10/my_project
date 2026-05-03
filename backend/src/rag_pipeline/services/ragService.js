const queryPreprocessingService = require('./queryPreprocessingService');
const vectorSearchService = require('./vectorSearchService');
const bm25KeywordSearchService = require('./bm25KeywordSearchService');
const hybridSearchService = require('./hybridSearchService');
const rerankingService = require('./rerankingService');
const summaryDeduplicationService = require('./summaryDeduplicationService');
const mongoDbTestcaseService = require('./mongoDbTestcaseService');
const logger = require('../../utils/logger');
const { OpenAI } = require('openai');

/**
 * Main RAG Service for Test Case Generation
 * Orchestrates the complete RAG pipeline: preprocessing → search → reranking → context preparation
 */

class RAGService {
  constructor() {
    this.openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
  }

  /**
   * Execute the complete RAG pipeline for a user story
   * @param {Object} userStory - User story data
   * @param {Object} options - Pipeline options
   * @returns {Object} - RAG results with context for LLM generation
   */
  async executePipeline(userStory, options = {}) {
    const startTime = Date.now();

    try {
      logger.info(`Starting RAG pipeline for user story: ${userStory.title?.substring(0, 50)}...`);

      const {
        searchMethod = 'hybrid', // 'vector', 'keyword', 'hybrid'
        maxResults = 10,
        useReranking = true,
        includeMetadata = true,
      } = options;

      // Step 1: Query Preprocessing
      logger.debug('Step 1: Query preprocessing');
      const preprocessedQuery = await queryPreprocessingService.preprocessQuery(userStory);

      // Step 1.5: Generate embeddings for MongoDB retrieval
      let embeddings = null;
      try {
        embeddings = await this.generateEmbeddings(userStory.title + ' ' + (userStory.description || ''));
      } catch (error) {
        logger.debug('Could not generate embeddings for MongoDB search:', error.message);
      }

      // Step 2: Search Execution
      logger.debug(`Step 2: ${searchMethod} search using MongoDB`);
      let searchResults = [];

      // Use MongoDB testcase service for retrieval
      const userStoryText = userStory.title + ' ' + (userStory.description || '') + ' ' + (userStory.acceptanceCriteria?.join(' ') || '');
      
      searchResults = await mongoDbTestcaseService.findRegressionTestcases(
        userStoryText,
        embeddings,
        {
          searchMethod,
          maxResults: maxResults * 2,
          minRelevanceScore: 0.2,
          includeMetadata
        }
      );

      // If MongoDB returns no results, fall back to existing search services
      if (searchResults.length === 0) {
        logger.debug('No MongoDB results, falling back to existing search services');
        searchResults = await this.executeFallbackSearch(preprocessedQuery, searchMethod, options);
      }

      // Step 3: Reranking (optional)
      let rerankedResults = searchResults;
      if (useReranking && searchResults.length > 1) {
        logger.debug('Step 3: Reranking results');
        rerankedResults = await rerankingService.rerank(
          searchResults,
          preprocessedQuery.originalQuery,
          { limit: maxResults * 2 }
        );
      }

      // Step 4: Summary & Deduplication
      logger.debug('Step 4: Summary and deduplication');
      const processedResults = await summaryDeduplicationService.processResults(
        rerankedResults,
        { maxResults, includeMetadata }
      );

      // Step 5: Context Preparation
      logger.debug('Step 5: Context preparation');
      const context = summaryDeduplicationService.prepareContext(
        processedResults.results,
        { maxTokens: 1500, includeTitles: true, includeContent: true }
      );

      const executionTime = Date.now() - startTime;

      logger.info(`RAG pipeline completed in ${executionTime}ms, found ${processedResults.results.length} relevant documents`);

      return {
        success: true,
        query: preprocessedQuery,
        results: processedResults.results || [],
        summary: processedResults.summary || '',
        context,
        stats: {
          ...(processedResults.stats || {}),
          executionTime,
          searchMethod,
          pipelineSteps: ['preprocessing', 'search', 'reranking', 'deduplication', 'context'],
        },
      };

    } catch (error) {
      logger.error('Error in RAG pipeline execution:', error);

      return {
        success: false,
        error: error.message,
        results: [],
        summary: 'RAG pipeline failed to execute.',
        context: { items: [], totalItems: 0, estimatedTokens: 0 },
        stats: {
          executionTime: Date.now() - startTime,
          error: true,
        },
      };
    }
  }

  /**
   * Generate embeddings for text using OpenAI
   * @param {string} text - Text to embed
   * @returns {Promise<Array<number>>} - Embedding vector
   */
  async generateEmbeddings(text) {
    if (!this.openai) {
      logger.warn('OpenAI API not configured, skipping embeddings generation');
      return null;
    }

    try {
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text,
        dimensions: 1536,
      });

      return response.data[0].embedding;
    } catch (error) {
      logger.error('Error generating embeddings:', error);
      return null;
    }
  }

  /**
   * Execute fallback search using existing search services
   * @param {Object} preprocessedQuery - Preprocessed query data
   * @param {string} searchMethod - Search method
   * @param {Object} options - Search options
   * @returns {Promise<Array>} - Search results
   */
  async executeFallbackSearch(preprocessedQuery, searchMethod, options) {
    switch (searchMethod) {
      case 'vector':
        return this.executeVectorSearch(preprocessedQuery, options);
      case 'keyword':
        return this.executeKeywordSearch(preprocessedQuery, options);
      case 'hybrid':
      default:
        return this.executeHybridSearch(preprocessedQuery, options);
    }
  }

  /**
   * Execute vector search
   * @param {Object} preprocessedQuery - Preprocessed query data
   * @param {Object} options - Search options
   * @returns {Array} - Search results
   */
  async executeVectorSearch(preprocessedQuery, options) {
    const results = await vectorSearchService.searchByText(
      preprocessedQuery.expandedQuery,
      {
        limit: options.maxResults || 20,
        filters: preprocessedQuery.filters,
        minSimilarity: 0.1,
      }
    );

    return results.map(result => ({
      ...result,
      finalScore: result.score, // For consistency with reranking
    }));
  }

  /**
   * Execute keyword search
   * @param {Object} preprocessedQuery - Preprocessed query data
   * @param {Object} options - Search options
   * @returns {Array} - Search results
   */
  async executeKeywordSearch(preprocessedQuery, options) {
    const keywordQuery = preprocessedQuery.searchTerms.keywords.join(' ');

    const results = await bm25KeywordSearchService.search(
      keywordQuery,
      {
        limit: options.maxResults || 20,
        minScore: 0.1,
        filters: preprocessedQuery.filters,
      }
    );

    return results.map(result => ({
      ...result,
      finalScore: result.score,
    }));
  }

  /**
   * Execute hybrid search
   * @param {Object} preprocessedQuery - Preprocessed query data
   * @param {Object} options - Search options
   * @returns {Array} - Search results
   */
  async executeHybridSearch(preprocessedQuery, options) {
    const results = await hybridSearchService.search(
      preprocessedQuery.expandedQuery,
      preprocessedQuery.searchTerms,
      {
        limit: options.maxResults || 20,
        filters: preprocessedQuery.filters,
      }
    );

    return results.map(result => ({
      ...result,
      finalScore: result.combinedScore || result.score,
    }));
  }

  /**
   * Find similar test cases for a given test case
   * @param {string} testCaseId - Test case ID to find similar cases for
   * @param {Object} options - Search options
   * @returns {Object} - Similar test cases
   */
  async findSimilarTestCases(testCaseId, options = {}) {
    try {
      logger.info(`Finding similar test cases for: ${testCaseId}`);

      const similarResults = await vectorSearchService.findSimilarDocuments(
        testCaseId,
        { limit: options.limit || 5, filters: { type: 'test_case' } }
      );

      const processedResults = await summaryDeduplicationService.processResults(
        similarResults.map(result => ({ ...result, finalScore: result.score })),
        { maxResults: options.limit || 5 }
      );

      return {
        success: true,
        originalTestCaseId: testCaseId,
        similarTestCases: processedResults.results,
        summary: processedResults.summary,
        stats: processedResults.stats,
      };

    } catch (error) {
      logger.error('Error finding similar test cases:', error);
      return {
        success: false,
        error: error.message,
        similarTestCases: [],
      };
    }
  }

  /**
   * Get RAG pipeline health and statistics
   * @returns {Object} - Health and stats
   */
  async getHealthStats() {
    try {
      const [
        vectorStats,
        keywordStats,
        hybridStats,
        ingestionStats,
      ] = await Promise.all([
        vectorSearchService.getSearchStats(),
        bm25KeywordSearchService.getIndexStats(),
        hybridSearchService.getSearchStats(),
        (await import('./ingestionService')).default.getIngestionStats(),
      ]);

      return {
        status: 'healthy',
        components: {
          vectorSearch: vectorStats,
          keywordSearch: keywordStats,
          hybridSearch: hybridStats,
          ingestion: ingestionStats,
        },
        overall: {
          totalDocuments: ingestionStats.total,
          searchReady: vectorStats.documentsWithEmbeddings > 0 && keywordStats.isBuilt,
          lastChecked: new Date().toISOString(),
        },
      };

    } catch (error) {
      logger.error('Error getting RAG health stats:', error);
      return {
        status: 'unhealthy',
        error: error.message,
        lastChecked: new Date().toISOString(),
      };
    }
  }

  /**
   * Rebuild search indexes
   * @returns {Object} - Rebuild results
   */
  async rebuildIndexes() {
    try {
      logger.info('Rebuilding RAG search indexes');

      const keywordRebuild = await bm25KeywordSearchService.buildIndex();

      return {
        success: true,
        keywordIndex: keywordRebuild,
        message: 'Search indexes rebuilt successfully',
      };

    } catch (error) {
      logger.error('Error rebuilding indexes:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Test the RAG pipeline with sample data
   * @returns {Object} - Test results
   */
  async runPipelineTest() {
    const testUserStory = {
      title: 'User login functionality',
      description: 'As a user, I want to log in to the system so that I can access my account',
      acceptanceCriteria: [
        'User can enter username and password',
        'System validates credentials',
        'User is redirected to dashboard on success',
        'Error message shown on invalid credentials',
      ],
    };

    logger.info('Running RAG pipeline test with sample user story');

    const result = await this.executePipeline(testUserStory, {
      searchMethod: 'hybrid',
      maxResults: 5,
      useReranking: true,
    });

    return {
      testPassed: result.success && result.results.length >= 0,
      result,
    };
  }
}

module.exports = new RAGService();