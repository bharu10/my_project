// backend/src/services/ragCacheService.js

/**
 * RAG Cache Service
 * Manages caching of embeddings, queries, and search results for performance optimization
 */

const redis = require('redis');
const logger = require('../utils/logger');

const CACHE_EXPIRY = {
  EMBEDDING: 24 * 60 * 60,      // 24 hours
  QUERY_RESULT: 12 * 60 * 60,   // 12 hours
  HEALTH_CHECK: 5 * 60,          // 5 minutes
  STATISTICS: 30 * 60             // 30 minutes
};

class RAGCacheService {
  constructor() {
    this.client = null;
    this.connected = false;
  }

  /**
   * Initialize Redis connection
   */
  async initialize() {
    try {
      if (this.client) return;

      this.client = redis.createClient({
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        db: process.env.REDIS_DB || 1,
        connectTimeout: 5000,
        retryStrategy: (times) => Math.min(times * 50, 2000)
      });

      this.client.on('error', (err) => {
        logger.error('Redis connection error:', err);
        this.connected = false;
      });

      this.client.on('connect', () => {
        logger.info('Redis cache connected');
        this.connected = true;
      });

      // Use Promise-based ping for modern Redis client
      const pingPromise = typeof this.client.ping === 'function' 
        ? new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('Redis ping timeout')), 5000);
            try {
              const result = this.client.ping();
              if (result && typeof result.then === 'function') {
                result.then(() => { clearTimeout(timeout); resolve(); }).catch(reject);
              } else {
                clearTimeout(timeout);
                resolve(result);
              }
            } catch (err) {
              clearTimeout(timeout);
              reject(err);
            }
          })
        : Promise.reject(new Error('Redis client ping not available'));

      await pingPromise;

      this.connected = true;
      logger.info('RAG cache service initialized');
    } catch (error) {
      logger.warn('Redis not available, running without cache:', error.message);
      this.connected = false;
    }
  }

  /**
   * Get cached embedding for query
   */
  async getCachedEmbedding(queryHash) {
    if (!this.connected) return null;

    try {
      const cacheKey = `embedding:${queryHash}`;
      const cached = await new Promise((resolve, reject) => {
        this.client.get(cacheKey, (err, data) => {
          if (err) reject(err);
          else resolve(data);
        });
      });

      if (cached) {
        logger.debug('Embedding cache hit', { queryHash });
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      logger.warn('Error retrieving cached embedding:', error.message);
      return null;
    }
  }

  /**
   * Cache embedding
   */
  async cacheEmbedding(queryHash, embedding) {
    if (!this.connected) return;

    try {
      const cacheKey = `embedding:${queryHash}`;
      await new Promise((resolve, reject) => {
        this.client.setex(
          cacheKey,
          CACHE_EXPIRY.EMBEDDING,
          JSON.stringify(embedding),
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.debug('Embedding cached', { queryHash });
    } catch (error) {
      logger.warn('Error caching embedding:', error.message);
    }
  }

  /**
   * Get cached query result
   */
  async getCachedQueryResult(queryHash) {
    if (!this.connected) return null;

    try {
      const cacheKey = `query:${queryHash}`;
      const cached = await new Promise((resolve, reject) => {
        this.client.get(cacheKey, (err, data) => {
          if (err) reject(err);
          else resolve(data);
        });
      });

      if (cached) {
        logger.debug('Query result cache hit', { queryHash });
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      logger.warn('Error retrieving cached query result:', error.message);
      return null;
    }
  }

  /**
   * Cache query result
   */
  async cacheQueryResult(queryHash, result) {
    if (!this.connected) return;

    try {
      const cacheKey = `query:${queryHash}`;
      await new Promise((resolve, reject) => {
        this.client.setex(
          cacheKey,
          CACHE_EXPIRY.QUERY_RESULT,
          JSON.stringify(result),
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.debug('Query result cached', { queryHash });
    } catch (error) {
      logger.warn('Error caching query result:', error.message);
    }
  }

  /**
   * Cache health check result
   */
  async cacheHealthCheck(health) {
    if (!this.connected) return;

    try {
      const cacheKey = 'rag:health';
      await new Promise((resolve, reject) => {
        this.client.setex(
          cacheKey,
          CACHE_EXPIRY.HEALTH_CHECK,
          JSON.stringify(health),
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.debug('Health check cached');
    } catch (error) {
      logger.warn('Error caching health check:', error.message);
    }
  }

  /**
   * Get cached health check
   */
  async getCachedHealthCheck() {
    if (!this.connected) return null;

    try {
      const cacheKey = 'rag:health';
      const cached = await new Promise((resolve, reject) => {
        this.client.get(cacheKey, (err, data) => {
          if (err) reject(err);
          else resolve(data);
        });
      });

      if (cached) {
        logger.debug('Health check cache hit');
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      logger.warn('Error retrieving cached health check:', error.message);
      return null;
    }
  }

  /**
   * Cache statistics
   */
  async cacheStatistics(stats) {
    if (!this.connected) return;

    try {
      const cacheKey = 'rag:stats';
      await new Promise((resolve, reject) => {
        this.client.setex(
          cacheKey,
          CACHE_EXPIRY.STATISTICS,
          JSON.stringify(stats),
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      logger.debug('Statistics cached');
    } catch (error) {
      logger.warn('Error caching statistics:', error.message);
    }
  }

  /**
   * Get cached statistics
   */
  async getCachedStatistics() {
    if (!this.connected) return null;

    try {
      const cacheKey = 'rag:stats';
      const cached = await new Promise((resolve, reject) => {
        this.client.get(cacheKey, (err, data) => {
          if (err) reject(err);
          else resolve(data);
        });
      });

      if (cached) {
        logger.debug('Statistics cache hit');
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      logger.warn('Error retrieving cached statistics:', error.message);
      return null;
    }
  }

  /**
   * Invalidate all RAG-related caches
   */
  async invalidateAll() {
    if (!this.connected) return;

    try {
      const keysPattern = 'rag:*';
      await new Promise((resolve, reject) => {
        this.client.keys(keysPattern, (err, keys) => {
          if (err) {
            reject(err);
          } else if (keys && keys.length > 0) {
            this.client.del(...keys, (delErr) => {
              if (delErr) reject(delErr);
              else resolve();
            });
          } else {
            resolve();
          }
        });
      });

      logger.info('All RAG caches invalidated');
    } catch (error) {
      logger.warn('Error invalidating RAG caches:', error.message);
    }
  }

  /**
   * Get cache statistics
   */
  async getCacheStats() {
    try {
      if (!this.connected) {
        return { status: 'disconnected' };
      }

      const info = await new Promise((resolve, reject) => {
        this.client.info('stats', (err, data) => {
          if (err) reject(err);
          else resolve(data);
        });
      });

      return {
        status: 'connected',
        info: info,
        connected: true
      };
    } catch (error) {
      logger.warn('Error getting cache stats:', error.message);
      return {
        status: 'error',
        message: error.message,
        connected: false
      };
    }
  }
}

module.exports = new RAGCacheService();
