const KnowledgeDocument = require('../models/knowledgeDocument');
const natural = require('natural');
const logger = require('../../utils/logger');

/**
 * BM25 Keyword Search Service for RAG Pipeline
 * Handles keyword-based search using BM25 scoring algorithm
 */

class BM25KeywordSearchService {
  constructor() {
    this.tfIdf = new natural.TfIdf();
    this.documentIndex = new Map(); // documentId -> index in tfIdf
    this.documents = []; // Array of document data
    this.isIndexBuilt = false;
  }

  /**
   * Build or rebuild the BM25 index from MongoDB documents
   * @param {Object} filters - Filters for documents to index
   * @returns {Object} - Index build statistics
   */
  async buildIndex(filters = { approvalStatus: 'approved' }) {
    try {
      logger.info('Building BM25 index...');

      // Clear existing index
      this.tfIdf = new natural.TfIdf();
      this.documentIndex.clear();
      this.documents = [];

      // Fetch documents from MongoDB
      let documents = [];
      try {
        documents = await KnowledgeDocument.find(filters).select(
          'documentId title content domain type qualityScore'
        );
      } catch (queryError) {
        // Collection might not exist yet, or other query issue
        logger.warn('Could not query KnowledgeDocument collection:', queryError.message);
        documents = [];
      }

      // If no documents found, skip index building
      if (!documents || documents.length === 0) {
        logger.info('No documents found to index - skipping BM25 index build');
        this.isIndexBuilt = false;
        return {
          totalDocuments: 0,
          indexSize: 0,
          status: 'skipped - no documents'
        };
      }

      logger.info(`Indexing ${documents.length} documents for BM25 search`);

      // Add each document to the index
      documents.forEach((doc, index) => {
        const searchableText = this.buildSearchableText(doc);
        this.tfIdf.addDocument(searchableText);
        this.documentIndex.set(doc.documentId, index);
        this.documents.push({
          id: doc.documentId,
          title: doc.title,
          content: doc.content,
          domain: doc.domain,
          type: doc.type,
          qualityScore: doc.qualityScore,
        });
      });

      this.isIndexBuilt = true;

      logger.info(`BM25 index built successfully with ${documents.length} documents`);

      return {
        totalDocuments: documents.length,
        indexSize: this.documentIndex.size,
        status: 'success'
      };

    } catch (error) {
      logger.error('Error building BM25 index:', error.message);
      this.isIndexBuilt = false;
      // Don't throw - allow RAG to continue without BM25 index
      return {
        totalDocuments: 0,
        indexSize: 0,
        status: 'failed',
        error: error.message
      };
    }
  }

  /**
   * Build searchable text from document
   * @param {Object} doc - Knowledge document
   * @returns {string} - Searchable text
   */
  buildSearchableText(doc) {
    // Combine title and content, normalize
    const text = `${doc.title} ${doc.content}`.toLowerCase();

    // Remove special characters and extra whitespace
    return text.replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /**
   * Search using BM25 scoring
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Array} - Search results with BM25 scores
   */
  async search(query, options = {}) {
    const {
      limit = 50,
      minScore = 0.1,
      filters = {},
      includeMetadata = true,
    } = options;

    try {
      if (!this.isIndexBuilt) {
        await this.buildIndex(filters);
      }

      logger.debug(`BM25 search for query: "${query}"`);

      // Tokenize query
      const tokenizer = new natural.WordTokenizer();
      const queryTerms = tokenizer.tokenize(query.toLowerCase());

      if (!queryTerms || queryTerms.length === 0) {
        return [];
      }

      const results = [];

      // Calculate BM25 score for each document
      this.tfIdf.tfidfs(queryTerms, (docIndex, measure, terms) => {
        if (measure > minScore) {
          const doc = this.documents[docIndex];
          if (doc) {
            results.push({
              document: includeMetadata ? this.formatDocument(doc) : { id: doc.id },
              score: measure,
              metadata: {
                type: doc.type,
                domain: doc.domain,
                qualityScore: doc.qualityScore,
              },
              matchedTerms: terms,
            });
          }
        }
      });

      // Sort by score descending and limit results
      const sortedResults = results
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      logger.debug(`BM25 search found ${sortedResults.length} results`);

      return sortedResults;

    } catch (error) {
      logger.error('Error performing BM25 search:', error);
      throw error;
    }
  }

  /**
   * Search with multiple keywords
   * @param {Array<string>} keywords - Array of keywords
   * @param {Object} options - Search options
   * @returns {Array} - Search results
   */
  async searchByKeywords(keywords, options = {}) {
    const query = keywords.join(' ');
    return this.search(query, options);
  }

  /**
   * Advanced search with field-specific queries
   * @param {Object} fieldQueries - Queries for specific fields
   * @param {Object} options - Search options
   * @returns {Array} - Search results
   */
  async advancedSearch(fieldQueries, options = {}) {
    try {
      const { title = '', content = '', domain = '' } = fieldQueries;

      // Build combined query with field weights
      let combinedQuery = '';

      if (title) combinedQuery += `${title} `;
      if (content) combinedQuery += `${content} `;
      if (domain) combinedQuery += `${domain} `;

      combinedQuery = combinedQuery.trim();

      if (!combinedQuery) {
        return [];
      }

      // Perform search
      const results = await this.search(combinedQuery, options);

      // Adjust scores based on field matches
      const adjustedResults = results.map(result => {
        let scoreMultiplier = 1.0;

        if (title && result.document.title.toLowerCase().includes(title.toLowerCase())) {
          scoreMultiplier *= 1.5; // Boost title matches
        }

        if (domain && result.document.domain === domain) {
          scoreMultiplier *= 1.2; // Boost domain matches
        }

        return {
          ...result,
          score: result.score * scoreMultiplier,
        };
      });

      // Re-sort after score adjustment
      return adjustedResults.sort((a, b) => b.score - a.score);

    } catch (error) {
      logger.error('Error in advanced BM25 search:', error);
      throw error;
    }
  }

  /**
   * Get search term frequencies in the index
   * @param {string} term - Search term
   * @returns {Object} - Term frequency data
   */
  getTermStats(term) {
    if (!this.isIndexBuilt) {
      return null;
    }

    const stats = {
      term,
      documentFrequency: 0,
      totalFrequency: 0,
      documents: [],
    };

    this.documents.forEach((doc, index) => {
      const tfidf = this.tfIdf.tfidf(term, index);
      if (tfidf > 0) {
        stats.documentFrequency++;
        stats.totalFrequency += tfidf;
        stats.documents.push({
          id: doc.id,
          score: tfidf,
        });
      }
    });

    return stats;
  }

  /**
   * Format document for response
   * @param {Object} doc - Document data
   * @returns {Object} - Formatted document
   */
  formatDocument(doc) {
    return {
      id: doc.id,
      type: doc.type,
      domain: doc.domain,
      title: doc.title,
      content: doc.content,
      qualityScore: doc.qualityScore,
    };
  }

  /**
   * Check if index needs rebuilding
   * @returns {boolean} - True if rebuild needed
   */
  async needsRebuild() {
    try {
      const dbCount = await KnowledgeDocument.countDocuments({
        approvalStatus: 'approved'
      });

      return dbCount !== this.documents.length;
    } catch (error) {
      logger.error('Error checking if rebuild needed:', error);
      return true;
    }
  }

  /**
   * Get index statistics
   * @returns {Object} - Index stats
   */
  getIndexStats() {
    return {
      isBuilt: this.isIndexBuilt,
      documentCount: this.documents.length,
      needsRebuild: this.needsRebuild(),
    };
  }
}

module.exports = new BM25KeywordSearchService();