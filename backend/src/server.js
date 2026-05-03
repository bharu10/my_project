// src/server.js
require('dotenv').config();

const app = require('./app');
const db = require('./config/database');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// ============================================================================
// SERVER INITIALIZATION & STARTUP
// ============================================================================

let server;

/**
 * Initialize database and start server
 */
async function startServer() {
  try {
    logger.info('Starting server...', { NODE_ENV, PORT });

    // Initialize database connection and schema
    await db.initializeDatabase();
    logger.info('Database initialized successfully');

    // Initialize RAG Cache Service (optional - will continue if Redis not available)
    try {
      const ragCacheService = require('./services/ragCacheService');
      await ragCacheService.initialize();
      logger.info('RAG Cache Service initialized');
    } catch (cacheError) {
      logger.warn('RAG Cache Service initialization failed, continuing without caching:', cacheError.message);
    }

    // Initialize RAG Pipeline (make MongoDB optional)
    try {
      const { initializeRAG } = require('./rag_pipeline');
      await initializeRAG();
      logger.info('RAG Pipeline initialized successfully');
    } catch (ragError) {
      logger.warn('RAG Pipeline initialization failed, continuing without RAG:', ragError.message);
    }

    // Start Express server
    server = app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`, {
        environment: NODE_ENV,
        url: `http://localhost:${PORT}`
      });

      // Log available endpoints
      logger.info('Available endpoints:', {
        health: 'GET /health',
        info: 'GET /api/info',
        auth: 'POST /api/auth/*',
        testcases: 'POST /api/testcases/generate',
        stories: 'GET /api/stories',
        rag: 'POST /api/rag/*',
        ragManagement: 'GET/POST /api/rag/management/*',
        export: 'POST /api/export/*'
      });
    });

    // Graceful shutdown on SIGTERM
    process.on('SIGTERM', () => {
      logger.info('SIGTERM signal received: closing HTTP server');
      shutdownServer();
    });

    // Graceful shutdown on SIGINT
    process.on('SIGINT', () => {
      logger.info('SIGINT signal received: closing HTTP server');
      shutdownServer();
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception:', error);
      shutdownServer();
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled rejection at:', promise, 'reason:', reason);
      shutdownServer();
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Gracefully shutdown the server
 */
async function shutdownServer() {
  try {
    logger.info('Shutting down server...');

    // Close HTTP server
    if (server) {
      server.close(() => {
        logger.info('HTTP server closed');
      });
    }

    // Close database connection
    await db.close();
    logger.info('Database connection closed');

    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown:', error);
    process.exit(1);
  }
}

// ============================================================================
// START SERVER
// ============================================================================

// Start the server if this is the main module
if (require.main === module) {
  startServer();
}

module.exports = { app, startServer, shutdownServer };
