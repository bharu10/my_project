// src/validators/schemas.js
const Joi = require('joi');

// Auth schemas
const signupSchema = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().min(2).max(255).optional(),
  organization: Joi.string().max(255).optional(),
  password: Joi.string()
    .min(8)
    .pattern(/[A-Z]/)
    .pattern(/[a-z]/)
    .pattern(/[0-9]/)
    .required()
    .messages({
      'string.pattern.base': 'Password must contain uppercase, lowercase, and number'
    })
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required()
});

// Test case generation schema
const generateTestCasesSchema = Joi.object({
  title: Joi.string().min(10).max(200).required(),
  description: Joi.string().min(50).max(2000).required(),
  acceptanceCriteria: Joi.array()
    .items(Joi.string().min(10).max(500))
    .min(1)
    .max(20)
    .required(),
  options: Joi.object({
    framework: Joi.string().valid('cypress','playwright','selenium','pytest').optional(),
    language: Joi.string().valid('javascript','typescript','python','java','csharp','ruby','go').optional(),
    enableRAG: Joi.boolean().default(false).optional(),
    searchMethod: Joi.string().valid('vector','keyword','hybrid').default('hybrid').optional(),
    ragSearchMethod: Joi.string().valid('vector','keyword','hybrid').default('hybrid').optional(),
    ragMaxResults: Joi.number().min(1).max(50).default(5).optional(),
    regressionCount: Joi.number().min(1).max(50).default(5).optional(),
    generationCount: Joi.number().min(1).max(20).default(5).optional(),
    ragUseReranking: Joi.boolean().default(true).optional()
  }).optional()
});

// Update test case schema
const updateTestCaseSchema = Joi.object({
  title: Joi.string().min(5).max(255).optional(),
  expectedResult: Joi.string().optional(),
  status: Joi.string()
    .valid('PENDING', 'PASSED', 'FAILED')
    .optional(),
  actualResult: Joi.string().optional(),
  steps: Joi.array().optional()
});

// Update profile schema
const updateProfileSchema = Joi.object({
  organization: Joi.string().max(255).optional(),
  firstName: Joi.string().max(100).optional(),
  lastName: Joi.string().max(100).optional()
});

// Export schema - supports both scriptIds (for scripts) and storyId (for test cases)
const exportSchema = Joi.object({
  storyId: Joi.string().uuid().optional(),
  scriptIds: Joi.array().items(Joi.string().uuid()).optional()
}).or('storyId', 'scriptIds'); // Require at least one of these

// Feature generator schemas
const convertToFeatureSchema = Joi.object({
  storyId: Joi.string().uuid().optional(),
  testCaseId: Joi.string().uuid().optional(),
  stepsText: Joi.string().min(10).optional(),
  title: Joi.string().min(3).max(255).allow(null, '').optional(),
  preconditions: Joi.string().max(500).allow(null, '').optional(),
  expectedResult: Joi.string().max(500).allow('').optional()
}).or('stepsText', 'storyId');

const generateScriptsFromFeatureSchema = Joi.object({
  storyId: Joi.string().uuid().optional(),
  featureText: Joi.string().min(50).max(5000).required(),
  options: Joi.object({
    framework: Joi.string().valid('cypress','playwright','selenium','pytest').optional(),
    language: Joi.string().valid('javascript','typescript','python','java','csharp','ruby','go').optional()
  }).optional()
});

module.exports = {
  signupSchema,
  loginSchema,
  refreshTokenSchema,
  generateTestCasesSchema,
  updateTestCaseSchema,
  exportSchema,
  updateProfileSchema,
  convertToFeatureSchema,
  generateScriptsFromFeatureSchema
};
