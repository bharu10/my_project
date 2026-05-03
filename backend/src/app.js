// src/app.js
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');
const database = require('./config/database');

// Middleware imports
const errorHandler = require('./middleware/errorHandler');
const rateLimiter = require('./middleware/rateLimiter');

// Route imports
const authRoutes = require('./routes/authRoutes');
const testcaseRoutes = require('./routes/testcaseRoutes');
const storyRoutes = require('./routes/storyRoutes');
const exportRoutes = require('./routes/exportRoutes');
const importRoutes = require('./routes/importRoutes');
const ragRoutes = require('./routes/ragRoutes');
const ragManagementRoutes = require('./routes/ragManagementRoutes');
const scriptRoutes = require('./testscript_generator/routes/scriptRoutes');
const featureRoutes = require('./feature_generator/routes/featureRoutes');
const deepevalRoutes = require('./deepeval/routes/evaluationRoutes');
const configRoutes = require('./routes/configRoutes');
const automationRoutes = require('./no_code_automation_generator/routes/automationRoutes');
const featureFileRoutes = require('./no_code_automation_generator/routes/featureFileRoutes');

const app = express();

// ============================================================================
// MIDDLEWARE CONFIGURATION
// ============================================================================

// Trust proxy (for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// CORS middleware
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://[::1]:3000',
  'http://[::1]:3001'
];

const isDev = process.env.NODE_ENV !== 'production';
const allowAllOrigins = isDev || process.env.CORS_ALLOW_ALL === 'true';

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    // Allow known local development origins or any origin in development mode
    if (allowedOrigins.includes(origin) || allowAllOrigins) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request ID middleware
app.use((req, res, next) => {
  req.requestId = require('uuid').v4();
  res.setHeader('X-Request-ID', req.requestId);
  logger.info('Incoming request', {
    requestId: req.requestId,
    method: req.method,
    path: req.path,
    ip: req.ip
  });
  next();
});

// Rate limiting
app.use('/api/', rateLimiter);

// ============================================================================
// HEALTH CHECK & INFO ENDPOINTS
// ============================================================================

/**
 * Health check endpoint (no rate limit)
 */
app.get('/health', (req, res) => {
  return res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

/**
 * API info endpoint
 */
app.get('/api/info', (req, res) => {
  return res.status(200).json({
    name: 'Test Case Generation Agent API',
    version: '1.0.0',
    description: 'LLM-powered automated test case generation',
    endpoints: {
      auth: '/api/auth',
      testcases: '/api/testcases',
      stories: '/api/stories',
      export: '/api/export',
      rag: '/api/rag'
    }
  });
});

// ============================================================================
// API ROUTES
// ============================================================================

/**
 * Authentication routes
 * - POST /api/auth/signup
 * - POST /api/auth/login
 * - POST /api/auth/refresh
 * - GET /api/auth/me
 * - PUT /api/auth/profile
 * - POST /api/auth/logout
 */
app.use('/api/auth', authRoutes);

/**
 * Test case routes
 * - POST /api/testcases/generate
 * - GET /api/testcases/story/:storyId
 * - GET /api/testcases/story/:storyId/:testcaseId
 * - PUT /api/testcases/story/:storyId/:testcaseId
 * - DELETE /api/testcases/story/:storyId/:testcaseId
 * - POST /api/testcases/story/:storyId/:testcaseId/validate
 */
app.use('/api/testcases', testcaseRoutes);

/**
 * Story routes
 * - GET /api/stories
 * - GET /api/stories/:storyId
 * - DELETE /api/stories/:storyId
 */
app.use('/api/stories', storyRoutes);

/**
 * Export routes
 * - POST /api/export/excel
 * - POST /api/export/json
 * - POST /api/export/csv
 * - GET /api/export/history
 */
app.use('/api/export', exportRoutes);

/**
 * Import routes
 * - POST /api/import/excel
 * - POST /api/import/file
 * - GET /api/import/status
 */
app.use('/api/import', importRoutes);

/**
 * RAG routes
 * - POST /api/rag/query
 * - POST /api/rag/ingest
 * - GET /api/rag/health
 * - POST /api/rag/rebuild-indexes
 * - GET /api/rag/stats
 * - POST /api/rag/test
 */
app.use('/api/rag', ragRoutes);

/**
 * RAG Management routes (Admin)
 * - GET /api/rag/management/feedback/analytics/:storyId
 * - GET /api/rag/management/feedback/performance
 * - GET /api/rag/management/feedback/improvements
 * - GET /api/rag/management/query-performance
 * - GET /api/rag/management/cache/status
 * - POST /api/rag/management/cache/invalidate
 * - POST /api/rag/management/feedback/record
 * - GET /api/rag/management/dashboard
 * - GET /api/rag/management/health-detail
 */
app.use('/api/rag/management', ragManagementRoutes);

/**
 * Script routes (Test Script Generator)
 * - POST /api/scripts/generate
 * - GET /api/scripts/story/:storyId
 */
app.use('/api/scripts', scriptRoutes);

/**
 * Feature routes (Feature File Generator)
 * - POST /api/feature/convert
 * - POST /api/feature/generate-scripts
 * - GET /api/feature
 * - GET /api/feature/:storyId
 * - DELETE /api/feature/:storyId/:featureId
 */
app.use('/api/feature', featureRoutes);

/**
 * Configuration routes
 * - GET /api/config/environment
 * - GET /api/config/llm
 */
app.use('/api/config', configRoutes);

/**
 * DeepEval routes (Metrics Evaluation)
 * - POST /api/deepeval/evaluate
 * - GET /api/deepeval/results/:testcaseId
 * - GET /api/deepeval/all-results
 * - GET /api/deepeval/metrics-summary
 */
app.use('/api/deepeval', deepevalRoutes);

/**
 * No-Code Automation routes
 * - POST /api/automation/generate
 * - POST /api/automation/record
 * - GET /api/automation/story/:storyId
 * - GET /api/automation/:recordingId
 * - PUT /api/automation/:recordingId
 * - DELETE /api/automation/:recordingId
 * - POST /api/automation/execute
 * - POST /api/automation/fix
 */
app.use('/api/automation', automationRoutes);

/**
 * Feature File routes
 * - GET /api/feature-files
 * - GET /api/feature-files/:id
 * - POST /api/feature-files
 * - PUT /api/feature-files/:id
 * - DELETE /api/feature-files/:id
 * - POST /api/feature-files/:id/scenarios
 * - PUT /api/feature-files/:featureId/scenarios/:scenarioId
 * - DELETE /api/feature-files/:featureId/scenarios/:scenarioId
 */
app.use('/api/feature-files', featureFileRoutes);

// ============================================================================
// 404 HANDLER
// ============================================================================

app.use((req, res) => {
  logger.warn('Route not found', {
    method: req.method,
    path: req.path
  });
  
  return res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
      statusCode: 404
    }
  });
});

// ============================================================================
// ERROR HANDLING MIDDLEWARE (Must be last)
// ============================================================================

app.use(errorHandler);

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = app;
