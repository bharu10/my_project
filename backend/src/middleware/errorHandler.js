// src/middleware/errorHandler.js
const logger = require('../utils/logger');

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled error:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message,
        requestId: req.id
      }
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication failed',
        requestId: req.id
      }
    });
  }

  // LLM timeout error
  if (err.message && err.message.includes('timeout')) {
    return res.status(504).json({
      error: {
        code: 'LLM_TIMEOUT',
        message: 'LLM service request timed out',
        requestId: req.id
      }
    });
  }

  // Default error response
  res.status(err.statusCode || 500).json({
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'production' 
        ? 'An internal server error occurred' 
        : err.message,
      requestId: req.id
    }
  });
};

module.exports = errorHandler;
