const KnowledgeDocument = require('../models/knowledgeDocument');
const logger = require('../../utils/logger');

/**
 * Vector Search Service for RAG Pipeline
 * Handles semantic search using embeddings
 */

class VectorSearchService {
  constructor() {
    const llmProvider = process.env.LLM_PROVIDER || 'groq';
    if (llmProvider === 'groq') {
      logger.info('✓ Vector search service initialized with GROQ provider fallback embeddings');
    }
    this.llmProvider = llmProvider;
    this.openai = null; // OpenAI not configured with GROQ - will use fallback
  }

  /**
   * Generate embeddings for search query
   * @param {string} query - Search query
   * @returns {Array<number>} - Query embedding vector
   */
  async generateQueryEmbedding(query) {
    if (!this.openai) {
      // Fallback: generate simple hash-based "embedding" for testing
      return this.fallbackEmbedding(query);
    }

    try {
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: query,
        dimensions: 1536,
      });

      return response.data[0].embedding;
    } catch (error) {
      logger.error('Error generating query embedding:', error);
      return this.fallbackEmbedding(query);
    }
  }

  /**
   * Fallback embedding generation for testing without OpenAI
   * @param {string} query - Query text
   * @returns {Array<number>} - Simple hash-based vector
   */
  fallbackEmbedding(query) {
    // Simple hash-based vector for testing (not for production)
    const vector = new Array(1536).fill(0);
    const hash = this.simpleHash(query);
    for (let i = 0; i < 1536; i++) {
      vector[i] = (hash * (i + 1)) % 2 - 1; // Values between -1 and 1
    }
    return vector;
  }

  /**
   * Simple hash function
   * @param {string} str - String to hash
   * @returns {number} - Hash number
   */
  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  /**
   * Perform vector similarity search
   * @param {Array<number>} queryEmbedding - Query embedding vector
   * @param {Object} options - Search options
   * @returns {Array} - Similar documents with scores
   */
  async search(queryEmbedding, options = {}) {
    const {
      limit = 50,
      minSimilarity = 0.1,
      filters = {},
      includeMetadata = true,
    } = options;

    try {
      logger.debug(`Performing vector search with limit: ${limit}, min similarity: ${minSimilarity}`);

      // Use the model's findSimilar method
      const results = await KnowledgeDocument.findSimilar(queryEmbedding, limit * 2, filters);

      // Filter by minimum similarity and limit results
      const filteredResults = results
        .filter(doc => doc.similarity >= minSimilarity)
        .slice(0, limit)
        .map(doc => ({
          document: includeMetadata ? this.formatDocument(doc) : { id: doc.documentId },
          score: doc.similarity,
          metadata: {
            type: doc.type,
            domain: doc.domain,
            qualityScore: doc.qualityScore,
          },
        }));

      logger.debug(`Vector search found ${filteredResults.length} results`);

      return filteredResults;

    } catch (error) {
      logger.error('Error performing vector search:', error);
      throw error;
    }
  }

  /**
   * Search with query text (includes embedding generation)
   * @param {string} query - Search query text
   * @param {Object} options - Search options
   * @returns {Array} - Search results
   */
  async searchByText(query, options = {}) {
    try {
      logger.debug(`Vector search by text: "${query.substring(0, 100)}..."`);

      // Generate embedding for the query
      const queryEmbedding = await this.generateQueryEmbedding(query);

      // Perform search
      return await this.search(queryEmbedding, options);

    } catch (error) {
      logger.error('Error in text-based vector search:', error);
      throw error;
    }
  }

  /**
   * Batch search for multiple queries
   * @param {Array<string>} queries - Array of search queries
   * @param {Object} options - Search options
   * @returns {Array} - Array of search results
   */
  async batchSearch(queries, options = {}) {
    try {
      logger.debug(`Batch vector search for ${queries.length} queries`);

      const results = await Promise.all(
        queries.map(query => this.searchByText(query, options))
      );

      return results;

    } catch (error) {
      logger.error('Error in batch vector search:', error);
      throw error;
    }
  }

  /**
   * Find similar documents to a given document
   * @param {string} documentId - Source document ID
   * @param {Object} options - Search options
   * @returns {Array} - Similar documents
   */
  async findSimilarDocuments(documentId, options = {}) {
    try {
      // Get the source document
      const sourceDoc = await KnowledgeDocument.findOne({ documentId });
      if (!sourceDoc) {
        throw new Error(`Document ${documentId} not found`);
      }

      // Search using the source document's embedding
      const results = await this.search(sourceDoc.embeddings, {
        ...options,
        limit: (options.limit || 10) + 1, // +1 to exclude the source document
      });

      // Exclude the source document from results
      return results.filter(result => result.document.id !== documentId);

    } catch (error) {
      logger.error('Error finding similar documents:', error);
      throw error;
    }
  }

  /**
   * Format document for response
   * @param {Object} doc - MongoDB document
   * @returns {Object} - Formatted document
   */
  formatDocument(doc) {
    return {
      id: doc.documentId,
      type: doc.type,
      domain: doc.domain,
      framework: doc.framework,
      testLevel: doc.testLevel,
      title: doc.title,
      content: doc.content,
      testCaseData: doc.testCaseData,
      qualityScore: doc.qualityScore,
      tags: doc.tags,
      createdAt: doc.createdAt,
      sourceId: doc.sourceId,
    };
  }

  /**
   * Get search performance statistics
   * @returns {Object} - Performance stats
   */
  async getSearchStats() {
    try {
      const totalDocuments = await KnowledgeDocument.countDocuments({
        approvalStatus: 'approved'
      });

      const documentsWithEmbeddings = await KnowledgeDocument.countDocuments({
        approvalStatus: 'approved',
        embeddings: { $exists: true, $ne: [] }
      });

      return {
        totalDocuments,
        documentsWithEmbeddings,
        embeddingCoverage: totalDocuments > 0 ? (documentsWithEmbeddings / totalDocuments) * 100 : 0,
      };

    } catch (error) {
      logger.error('Error getting search stats:', error);
      throw error;
    }
  }
}

module.exports = new VectorSearchService();