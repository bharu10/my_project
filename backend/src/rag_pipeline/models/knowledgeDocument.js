const mongoose = require('mongoose');

/**
 * Knowledge Document Schema for RAG Pipeline
 * Stores test cases and other knowledge with vector embeddings for retrieval
 */

const knowledgeDocumentSchema = new mongoose.Schema({
  // Unique identifier for the document
  documentId: {
    type: String,
    required: true,
    unique: true,
  },

  // Document type (test_case, requirement, best_practice, etc.)
  type: {
    type: String,
    required: true,
    enum: ['test_case', 'user_story', 'requirement', 'best_practice'],
    default: 'test_case',
  },

  // Domain classification (e-commerce, banking, healthcare, etc.)
  domain: {
    type: String,
    required: true,
  },

  // Testing framework (jest, cypress, selenium, etc.)
  framework: {
    type: String,
  },

  // Test level (unit, integration, e2e, api, ui)
  testLevel: {
    type: String,
    enum: ['unit', 'integration', 'e2e', 'api', 'ui'],
  },

  // Document title
  title: {
    type: String,
    required: true,
  },

  // Full content for full-text search
  content: {
    type: String,
    required: true,
  },

  // Structured test case data (if type is test_case)
  testCaseData: {
    storyId: String,
    testCaseId: String,
    preconditions: String,
    steps: [{
      number: Number,
      action: String,
      expectedResult: String,
    }],
    testData: mongoose.Schema.Types.Mixed,
    expectedResult: String,
    scenarioType: {
      type: String,
      enum: ['POSITIVE', 'NEGATIVE', 'EDGE'],
    },
    acceptanceCriteriaMapping: [Number],
    confidenceScore: Number,
  },

  // Vector embeddings for semantic search
  embeddings: {
    type: [Number], // Array of floats
    required: true,
  },

  // Embedding metadata
  embeddingModel: {
    type: String,
    default: 'mistral-embed',
  },

  embeddingDimensions: {
    type: Number,
    default: 1024,
  },

  // Approval and quality status
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved',
  },

  // Quality score (0-100)
  qualityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 50,
  },

  // Usage tracking
  usageCount: {
    type: Number,
    default: 0,
  },

  lastRetrievedAt: Date,

  // Source information
  sourceId: String, // Original PostgreSQL ID
  sourceType: String, // 'postgresql_migration', 'manual_upload', etc.

  // Metadata
  tags: [String],
  createdBy: String,
  updatedBy: String,

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Atlas Search indexes handle all retrieval queries (BM25 and Vector Search)
// Regular database indexes are removed to avoid redundancy

// Static methods for vector search
knowledgeDocumentSchema.statics.findSimilar = async function(queryEmbedding, limit = 10, filters = {}) {
  // Basic cosine similarity search (can be optimized with MongoDB Atlas Vector Search)
  const pipeline = [
    {
      $match: {
        ...filters,
        approvalStatus: 'approved',
      },
    },
    {
      $addFields: {
        similarity: {
          $let: {
            vars: {
              dotProduct: {
                $reduce: {
                  input: { $range: [0, { $size: '$embeddings' }] },
                  initialValue: 0,
                  in: {
                    $add: [
                      '$$value',
                      { $multiply: [{ $arrayElemAt: ['$embeddings', '$$this'] }, { $arrayElemAt: [queryEmbedding, '$$this'] }] }
                    ]
                  }
                }
              },
              magnitudeA: {
                $sqrt: {
                  $reduce: {
                    input: '$embeddings',
                    initialValue: 0,
                    in: { $add: ['$$value', { $multiply: ['$$this', '$$this'] }] }
                  }
                }
              },
              magnitudeB: {
                $sqrt: {
                  $reduce: {
                    input: queryEmbedding,
                    initialValue: 0,
                    in: { $add: ['$$value', { $multiply: ['$$this', '$$this'] }] }
                  }
                }
              }
            },
            in: {
              $cond: {
                if: { $and: [{ $ne: ['$$magnitudeA', 0] }, { $ne: ['$$magnitudeB', 0] }] },
                then: { $divide: ['$$dotProduct', { $multiply: ['$$magnitudeA', '$$magnitudeB'] }] },
                else: 0
              }
            }
          }
        }
      }
    },
    {
      $match: {
        similarity: { $gte: 0.1 } // Minimum similarity threshold
      }
    },
    {
      $sort: { similarity: -1 }
    },
    {
      $limit: limit
    }
  ];

  return this.aggregate(pipeline);
};

// Instance method to update usage
knowledgeDocumentSchema.methods.incrementUsage = function() {
  this.usageCount += 1;
  this.lastRetrievedAt = new Date();
  return this.save();
};

// Use collection name from environment variable or default to 'testcases'
const collectionName = process.env.MONGODB_COLLECTION_NAME || 'testcases';
const KnowledgeDocument = mongoose.model('KnowledgeDocument', knowledgeDocumentSchema, collectionName);

module.exports = KnowledgeDocument;