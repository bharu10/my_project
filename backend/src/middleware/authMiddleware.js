// src/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

/**
 * Authenticate JWT token from Authorization header
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extract token after 'Bearer '

  // Treat explicit 'undefined' or 'null' strings as no token (common from browser bugs)
  const tokenMissingOrInvalidString = !token || token === 'undefined' || token === 'null';

  if (tokenMissingOrInvalidString) {
    // In development, allow requests without token for convenience (dev UI)
    if (process.env.NODE_ENV === 'development') {
      req.user = {
        id: 'dev-user-1',
        email: 'dev@testcase.ai',
        role: 'QA_ANALYST'
      };
      return next();
    }

    return res.status(401).json({
      error: {
        code: 'INVALID_TOKEN',
        message: 'Access token is required',
        requestId: req.id
      }
    });
  }

  try {
    // Allow dev test tokens for development mode
    if (token.startsWith('dev-test-token-') && process.env.NODE_ENV === 'development') {
      req.user = {
        id: 'dev-user-1',
        email: 'dev@testcase.ai',
        role: 'QA_ANALYST'
      };
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      // In development, allow expired tokens to fall back to a dev user
      if (process.env.NODE_ENV === 'development') {
        req.user = {
          id: 'dev-user-1',
          email: 'dev@testcase.ai',
          role: 'QA_ANALYST'
        };
        return next();
      }

      return res.status(401).json({
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Access token has expired. Please use refresh token.',
          requestId: req.id
        }
      });
    }
    logger.error('Token verification error:', error);
    // In development, fall back to a dev user instead of blocking the request so the UI can function
    if (process.env.NODE_ENV === 'development') {
      req.user = {
        id: 'dev-user-1',
        email: 'dev@testcase.ai',
        role: 'QA_ANALYST'
      };
      return next();
    }

    return res.status(401).json({
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or malformed token',
        requestId: req.id
      }
    });
  }
};

/**
 * Authorize user by role
 */
const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
          requestId: req.id
        }
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions for this operation',
          requestId: req.id
        }
      });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRole
};
