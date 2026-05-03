const KnowledgeDocument = require('../models/knowledgeDocument');
const logger = require('../../utils/logger');

/**
 * MongoDB Testcase Service for RAG Pipeline
 * Retrieves test cases from MongoDB for regression testing and RAG context
 */

class MongoDbTestcaseService {
  /**
   * Search for regression test cases in MongoDB
   * Retrieves existing test cases relevant to the provided user story
   * Uses MongoDB's native search indexes (bm25_search and testcase_vector_index)
   * @param {string} userStoryText - Combined user story content
   * @param {Array<number>} embeddings - Semantic embeddings of the user story
   * @param {Object} options - Search options
   * @returns {Promise<Array>} - Array of relevant test cases
   */
  async findRegressionTestcases(userStoryText, embeddings, options = {}) {
    const {
      searchMethod = 'hybrid',
      maxResults = 5,
      minRelevanceScore = 0.3,
      includeMetadata = true
    } = options;

    try {
      logger.debug(`Searching for regression testcases using ${searchMethod} method with MongoDB Atlas Search`);
      
      let results = [];

      switch (searchMethod) {
        case 'vector':
          results = await this.mongoDbVectorSearch(embeddings, { maxResults, minScore: minRelevanceScore });
          break;
        case 'keyword':
          results = await this.mongoDbKeywordSearch(userStoryText, { maxResults, minScore: minRelevanceScore });
          break;
        case 'hybrid':
        default:
          results = await this.mongoDbHybridSearch(userStoryText, embeddings, { maxResults, minScore: minRelevanceScore });
          break;
      }

      // Fall back to basic regex search if MongoDB search fails
      if (results.length === 0) {
        logger.warn('MongoDB Atlas Search indexes not available, falling back to regex search');
        results = await this.fallbackRegexSearch(userStoryText, { maxResults, minScore: minRelevanceScore });
      }

      logger.info(`Found ${results.length} regression testcases using ${searchMethod} search`);
      return results;
    } catch (error) {
      logger.error('Error in findRegressionTestcases:', error);
      return [];
    }
  }

  /**
   * Find test cases from the native testcases MongoDB collection
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} - Results from testcases collection
   */
  async fallbackRegexSearch(query, options = {}) {
    const { maxResults = 5, minScore = 0.3 } = options;

    try {
      // Get the MongoDB connection
      const connection = require('mongoose').connection;
      if (!connection.readyState) {
        logger.warn('MongoDB not connected, skipping native collection search');
        return [];
      }

      const db = connection.getClient().db(process.env.MONGODB_DB_NAME || 'db_testcases');
      const collection = db.collection(process.env.MONGODB_COLLECTION_NAME || 'testcases');

      // Build search query - search across common testcase fields
      const searchTerms = query.toLowerCase().split(/\s+/);
      const searchRegex = new RegExp(searchTerms.join('|'), 'i');
      
      const mongoQuery = {
        $or: [
          { title: searchRegex },
          { content: searchRegex },
          { domain: searchRegex },
          { framework: searchRegex },
          { 'testCaseData.preconditions': searchRegex },
          { 'testCaseData.expectedResult': searchRegex },
          { 'testCaseData.scenarioType': searchRegex },
          { tags: searchRegex }
        ]
      };

      // Execute search
      const results = await collection
        .find(mongoQuery)
        .limit(maxResults * 2)
        .toArray();

      // Score and rank results
      const scored = results.map((doc, idx) => {
        // Calculate simple relevance score based on keyword matches
        let score = 0;
        const docStr = JSON.stringify(doc).toLowerCase();
        searchTerms.forEach(term => {
          const matches = (docStr.match(new RegExp(term, 'g')) || []).length;
          score += matches * 0.1;
        });
        score = Math.min(1, Math.max(0, score / (idx + 0.5))); // Normalize and apply position decay

        return {
          document: doc,
          score: score || 0.5, // Default to 0.5 if no matches
          searchMethod: 'regex-fallback'
        };
      });

      return scored
        .filter(item => item.score >= minScore)
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults);
    } catch (error) {
      logger.debug(`Fallback regex search failed: ${error.message}`);
      return [];
    }
  }

  /**
   * MongoDB Atlas Vector Search using native testcase_vector_index
   * @param {Array<number>} embeddings - Query embeddings
   * @param {Object} options - Search options
   * @returns {Promise<Array>} - Search results
   */
  async mongoDbVectorSearch(embeddings, options = {}) {
    const { maxResults = 5, minScore = 0.3 } = options;

    try {
      if (!embeddings || embeddings.length === 0) {
        logger.warn('No embeddings provided for vector search');
        return [];
      }

      const connection = require('mongoose').connection;
      if (!connection.readyState) {
        logger.warn('MongoDB not connected');
        return [];
      }

      const db = connection.getClient().db(process.env.MONGODB_DB_NAME || 'db_testcases');
      const collection = db.collection(process.env.MONGODB_COLLECTION_NAME || 'testcases');

      // Use MongoDB Atlas Vector Search aggregation pipeline
      const vectorIndexName = process.env.MONGODB_VECTOR_SEARCH_INDEX || 'testcase_vector_index';
      const results = await collection
        .aggregate([
          {
            $search: {
              index: vectorIndexName,
              knnBeta: {
                vector: embeddings,
                path: 'embeddings', // Match the schema field name
                k: maxResults
              },
              returnStoredSource: true
            }
          },
          {
            $project: {
              document: '$$ROOT',
              score: { $meta: 'searchScore' }
            }
          },
          {
            $limit: maxResults
          }
        ])
        .toArray();

      return results.map(item => ({
        document: item.document,
        score: item.score || 0.8,
        searchMethod: 'mongodb-vector'
      }));
    } catch (error) {
      logger.debug(`MongoDB vector search failed: ${error.message}`);
      return [];
    }
  }

  /**
   * MongoDB Atlas BM25 Search using native bm25_search index
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} - Search results
   */
  async mongoDbKeywordSearch(query, options = {}) {
    const { maxResults = 5, minScore = 0.3 } = options;

    try {
      const connection = require('mongoose').connection;
      if (!connection.readyState) {
        logger.warn('MongoDB not connected');
        return [];
      }

      const db = connection.getClient().db(process.env.MONGODB_DB_NAME || 'db_testcases');
      const collection = db.collection(process.env.MONGODB_COLLECTION_NAME || 'testcases');

      // Use MongoDB Atlas BM25 Search aggregation pipeline
      const bm25IndexName = process.env.MONGODB_BM25_SEARCH_INDEX || 'testcase_bm25_index';
      const results = await collection
        .aggregate([
          {
            $search: {
              index: bm25IndexName,
              text: {
                query: query,
                path: [
                  'title',
                  'content',
                  'domain',
                  'type',
                  'framework',
                  'tags',
                  'sourceType',
                  'testCaseData.preconditions',
                  'testCaseData.expectedResult',
                  'testCaseData.scenarioType'
                ]
              }
            }
          },
          {
            $project: {
              document: '$$ROOT',
              score: { $meta: 'searchScore' }
            }
          },
          {
            $limit: maxResults
          }
        ])
        .toArray();

      return results.map(item => ({
        document: item.document,
        score: item.score || 0.7,
        searchMethod: 'mongodb-bm25'
      }));
    } catch (error) {
      logger.debug(`MongoDB BM25 search failed: ${error.message}`);
      return [];
    }
  }

  /**
   * MongoDB Atlas Hybrid Search combining both BM25 and Vector Search
   * @param {string} query - Search query text
   * @param {Array<number>} embeddings - Query embeddings
   * @param {Object} options - Search options
   * @returns {Promise<Array>} - Combined results
   */
  async mongoDbHybridSearch(query, embeddings, options = {}) {
    const { maxResults = 5, minScore = 0.3, vectorWeight = 0.6, keywordWeight = 0.4 } = options;

    try {
      // Execute both searches in parallel
      const [vectorResults, keywordResults] = await Promise.all([
        this.mongoDbVectorSearch(embeddings, { maxResults: maxResults * 2, minScore: minScore * 0.8 }),
        this.mongoDbKeywordSearch(query, { maxResults: maxResults * 2, minScore: minScore * 0.8 })
      ]);

      // Combine results using map to avoid duplicates
      const resultMap = new Map();

      // Add vector results
      vectorResults.forEach(result => {
        const docId = result.document._id.toString();
        resultMap.set(docId, {
          document: result.document,
          vectorScore: result.score,
          keywordScore: 0,
          searchSources: ['vector']
        });
      });

      // Add or merge keyword results
      keywordResults.forEach(result => {
        const docId = result.document._id.toString();
        if (resultMap.has(docId)) {
          const existing = resultMap.get(docId);
          existing.keywordScore = result.score;
          existing.searchSources.push('keyword');
        } else {
          resultMap.set(docId, {
            document: result.document,
            vectorScore: 0,
            keywordScore: result.score,
            searchSources: ['keyword']
          });
        }
      });

      // Calculate combined scores and sort
      return Array.from(resultMap.values())
        .map(item => ({
          document: item.document,
          score: (item.vectorScore * vectorWeight) + (item.keywordScore * keywordWeight),
          searchMethod: 'mongodb-hybrid',
          sources: item.searchSources
        }))
        .filter(item => item.score >= minScore)
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults);
    } catch (error) {
      logger.error('Error in hybrid search:', error);
      // Fall back to keyword search if hybrid fails
      return this.mongoDbKeywordSearch(query, { maxResults, minScore });
    }
  }

  /**
   * Format retrieved test cases for display
   * @param {Array} testcases - Retrieved test cases from MongoDB
   * @returns {Array} - Formatted test cases
   */
  formatTestcasesForDisplay(testcases) {
    return testcases.map(item => {
      const doc = item.document;
      
      // Handle both native collection and MongoDB Atlas Search formats
      return {
        id: doc.documentId || doc._id?.toString() || doc.id,
        title: doc.title || 'Untitled Test Case',
        content: (doc.content || doc.testContent || doc.description || '').substring(0, 200),
        domain: doc.domain || 'General',
        testLevel: doc.testLevel || doc.type || 'unit',
        framework: doc.framework || 'Unknown',
        testCaseData: doc.testCaseData || {
          preconditions: doc.preconditions,
          steps: doc.steps,
          testData: doc.testData,
          expectedResult: doc.expectedResult,
          scenarioType: doc.scenarioType
        },
        relevanceScore: (item.score * 100).toFixed(1),
        searchMethod: item.searchMethod,
        sources: item.sources || [item.searchMethod],
        qualityScore: doc.qualityScore || item.score,
        approvalStatus: doc.approvalStatus || 'draft',
        createdAt: doc.createdAt || new Date().toISOString()
      };
    });
  }
}

module.exports = new MongoDbTestcaseService();
