/**
 * RAG Pipeline Module
 * Exports all RAG-related services and utilities
 */

// Services
const ragService = require('./services/ragService');
const ingestionService = require('./services/ingestionService');
const queryPreprocessingService = require('./services/queryPreprocessingService');
const vectorSearchService = require('./services/vectorSearchService');
const bm25KeywordSearchService = require('./services/bm25KeywordSearchService');
const hybridSearchService = require('./services/hybridSearchService');
const rerankingService = require('./services/rerankingService');
const summaryDeduplicationService = require('./services/summaryDeduplicationService');
const mongoDbTestcaseService = require('./services/mongoDbTestcaseService');

// Models
const KnowledgeDocument = require('./models/knowledgeDocument');

// Config
const mongodb = require('./config/mongodb');

module.exports = {
  // Main service
  ragService,

  // Individual services
  ingestionService,
  queryPreprocessingService,
  vectorSearchService,
  bm25KeywordSearchService,
  hybridSearchService,
  rerankingService,
  summaryDeduplicationService,
  mongoDbTestcaseService,

  // Models
  KnowledgeDocument,

  // Config
  mongodb,

  // Utility functions
  initializeRAG: async () => {
    try {
      // Connect to MongoDB
      await mongodb.connectMongoDB();

      // Build BM25 index (optional - will continue if this fails)
      try {
        await bm25KeywordSearchService.buildIndex();
      } catch (indexError) {
        console.warn('⚠️  BM25 index build skipped (collection may not exist):', indexError.message);
        // Continue without BM25 index - RAG will still work with mongoDbTestcaseService
      }

      console.log('✅ RAG Pipeline initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize RAG Pipeline:', error);
      throw error;
    }
  },

  shutdownRAG: async () => {
    try {
      await mongodb.disconnectMongoDB();
      console.log('🔄 RAG Pipeline shut down successfully');
    } catch (error) {
      console.error('❌ Error shutting down RAG Pipeline:', error);
      throw error;
    }
  },
};