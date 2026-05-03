# RAG Pipeline Implementation for Test Case Generation

**Version**: 1.1  
**Last Updated**: May 3, 2026  
**Status**: Production Ready

## Overview

This document describes the implementation of a Retrieval-Augmented Generation (RAG) pipeline integrated into the test case generation system. The RAG pipeline enhances test case generation by retrieving relevant existing test cases from a MongoDB knowledge base and using them as context for generating domain-specific test cases.

## Architecture

The RAG pipeline consists of the following components:

1. **Query Preprocessing** - Analyzes user stories and prepares search queries
2. **Vector Search** - Semantic similarity search using OpenAI embeddings
3. **BM25 Keyword Search** - Full-text search using BM25 scoring
4. **Hybrid Search** - Combines vector and keyword search results
5. **Reranking** - Re-ranks results using rule-based and optional cross-encoder scoring
6. **Summary & Deduplication** - Consolidates results and removes duplicates
7. **MongoDB Ingestion** - Migrates existing test cases to the knowledge base

## Directory Structure

```
backend/src/rag_pipeline/
├── config/
│   └── mongodb.js              # MongoDB connection configuration
├── models/
│   └── knowledgeDocument.js    # Mongoose schema for knowledge documents
├── services/
│   ├── ragService.js           # Main RAG orchestration service
│   ├── ingestionService.js     # Data ingestion from PostgreSQL
│   ├── queryPreprocessingService.js  # Query analysis and expansion
│   ├── vectorSearchService.js  # Vector similarity search
│   ├── bm25KeywordSearchService.js   # BM25 keyword search
│   ├── hybridSearchService.js  # Combined search methods
│   ├── rerankingService.js     # Result reranking
│   └── summaryDeduplicationService.js # Result consolidation
└── index.js                    # Module exports and initialization
```

## MongoDB Schema

### Knowledge Document Collection

```javascript
{
  documentId: String,           // Unique identifier
  type: String,                 // 'test_case', 'user_story', etc.
  domain: String,               // Inferred domain (e-commerce, banking, etc.)
  framework: String,            // Testing framework
  testLevel: String,            // 'unit', 'integration', 'e2e', etc.
  title: String,                // Document title
  content: String,              // Full searchable content
  testCaseData: Object,         // Structured test case data
  embeddings: [Number],         // OpenAI embeddings vector
  embeddingModel: String,       // Model used for embeddings
  approvalStatus: String,       // 'approved', 'pending', 'rejected'
  qualityScore: Number,         // 0-100 quality rating
  usageCount: Number,           // Retrieval frequency
  tags: [String],               // Search tags
  createdAt: Date,
  updatedAt: Date
}
```

## API Endpoints

### Test Case Generation with RAG

```
POST /api/testcases/generate
Content-Type: application/json

{
  "userId": "user123",
  "title": "User login functionality",
  "description": "As a user, I want to log in...",
  "acceptanceCriteria": ["User can enter credentials", "..."],
  "options": {
    "enableRAG": true,
    "ragSearchMethod": "hybrid",
    "ragMaxResults": 5,
    "ragUseReranking": true
  }
}
```

### RAG Health Check

```
GET /api/rag/health
```

Response:
```json
{
  "status": "healthy",
  "components": {
    "vectorSearch": { "totalDocuments": 150, "embeddingCoverage": 95.2 },
    "keywordSearch": { "isBuilt": true, "documentCount": 150 },
    "hybridSearch": { "hybridReady": true }
  }
}
```

### Data Ingestion

```
POST /api/rag/ingest
Content-Type: application/json

{
  "limit": 100,
  "offset": 0,
  "batchSize": 10
}
```

### Manual RAG Query

```
POST /api/rag/query
Content-Type: application/json

{
  "userStory": {
    "title": "Shopping cart checkout",
    "description": "As a customer...",
    "acceptanceCriteria": [...]
  },
  "options": {
    "searchMethod": "hybrid",
    "maxResults": 5
  }
}
```

## Pipeline Flow

### 1. Query Preprocessing

**Input:** User story (title, description, acceptance criteria)

**Process:**
- Extract entities and intent using LLM analysis
- Infer domain from content keywords
- Expand query with synonyms and domain terms
- Generate search filters

**Output:**
```javascript
{
  originalQuery: "full text",
  analysis: {
    intent: "purchase_product",
    entities: ["cart", "checkout", "payment"],
    domain: "e-commerce",
    testTypes: ["e2e", "integration"]
  },
  expandedQuery: "expanded search text",
  searchTerms: { semantic, keywords, hybrid, filters },
  filters: { domain: "e-commerce", approvalStatus: "approved" }
}
```

### 2. Search Methods

#### Vector Search
- Generate embeddings for query using OpenAI text-embedding-3-small
- Find similar documents using cosine similarity
- Return top-k results with similarity scores

#### BM25 Keyword Search
- Tokenize query and search terms
- Calculate BM25 scores for all documents
- Return results ranked by relevance

#### Hybrid Search
- Execute both vector and keyword search in parallel
- Combine results using weighted scoring or RRF
- Apply diversity penalty for domain/type balance

### 3. Reranking

**Rule-based Scoring:**
- Quality score (based on approval status, usage, recency)
- Relevance score (keyword matches, semantic similarity)
- Combined final score with configurable weights

**Optional Cross-encoder:**
- Use OpenAI GPT for pairwise relevance assessment
- More accurate but slower and more expensive

### 4. Context Preparation

**Consolidation:**
- Remove duplicates (similarity > 0.85)
- Limit to top N results
- Generate summary of findings

**Context Assembly:**
- Format retrieved test cases for LLM consumption
- Include titles, content snippets, and structured data
- Estimate token usage

## Integration Points

### Orchestration Service

The RAG pipeline integrates into the existing test case generation workflow:

```javascript
// Phase 1: Create story
const story = await storyService.createStory(userId, title, description, acceptanceCriteria);

// Phase 1.5: RAG Retrieval (optional)
if (options.enableRAG) {
  const ragResult = await ragService.executePipeline(userStory, options);
  ragContext = ragResult.context;
}

// Phase 2: Generate with LLM (enhanced with RAG context)
const generatedCases = await llmService.generateTestCases(
  title, description, acceptanceCriteria, ragContext
);
```

### LLM Service Enhancement

The LLM prompt is augmented with retrieved examples:

```
Here are some relevant test cases from similar user stories:

Example 1: Successful login with valid credentials
Content: User enters username and password, clicks login...
Type: POSITIVE

Example 2: Login with invalid password
Content: User enters wrong password, sees error message...
Type: NEGATIVE

[Original prompt continues...]
```

## Configuration

### Environment Variables

```bash
# MongoDB
MONGODB_URI=mongodb://localhost:27017/testcase_rag

# OpenAI (for embeddings and optional cross-encoder)
OPENAI_API_KEY=sk-...

# RAG Pipeline Settings
RAG_DEFAULT_SEARCH_METHOD=hybrid
RAG_DEFAULT_MAX_RESULTS=5
RAG_USE_RERANKING=true
RAG_EMBEDDING_MODEL=text-embedding-3-small
```

### Initialization

The RAG pipeline initializes on server startup:

```javascript
// server.js
const { initializeRAG } = require('./rag_pipeline');
await initializeRAG(); // Connects MongoDB and builds indexes
```

## Performance Targets

| Component | Target | Current Implementation |
|-----------|--------|----------------------|
| Query Preprocessing | <500ms | LLM analysis + rule-based expansion |
| Vector Search | <200ms | Cosine similarity on indexed embeddings |
| BM25 Search | <100ms | In-memory index with natural library |
| Hybrid Search | <300ms | Parallel execution + combination |
| Reranking | <200ms | Rule-based scoring |
| Total Pipeline | <1000ms | End-to-end with 5 results |

## Monitoring & Analytics

### Health Checks

- MongoDB connection status
- Index build status and document counts
- Embedding coverage percentage
- Search performance metrics

### Usage Tracking

- Query frequency and success rates
- Retrieved document usage counts
- Generation outcome correlation
- Performance bottlenecks

## Data Ingestion Workflow

### Initial Migration

```javascript
// Migrate existing test cases from PostgreSQL
const result = await ingestionService.ingestTestCases({
  limit: 1000,
  batchSize: 10
});

console.log(`Ingested: ${result.ingested}, Skipped: ${result.skipped}`);
```

### Domain Inference

Automatic domain detection based on keywords:

```javascript
const domainKeywords = {
  'e-commerce': ['shopping', 'cart', 'product', 'order'],
  'banking': ['account', 'transaction', 'balance'],
  'healthcare': ['patient', 'medical', 'appointment']
};
```

### Incremental Updates

- New test cases automatically ingested
- Embeddings generated in background
- Indexes updated incrementally

## Frontend Integration

### Dashboard Screen

A new React component displays RAG retrieval results:

```jsx
// pages/RAGDashboard.jsx
const RAGDashboard = () => {
  const [ragResults, setRagResults] = useState([]);

  const handleRAGQuery = async (userStory) => {
    const response = await fetch('/api/rag/query', {
      method: 'POST',
      body: JSON.stringify({ userStory })
    });
    const results = await response.json();
    setRagResults(results);
  };

  return (
    <div>
      <h2>RAG Retrieval Results</h2>
      {ragResults.map(result => (
        <div key={result.document.id}>
          <h3>{result.document.title}</h3>
          <p>Score: {result.score}</p>
          <p>Domain: {result.document.domain}</p>
        </div>
      ))}
    </div>
  );
};
```

## Testing & Validation

### Unit Tests

```javascript
// Test individual components
describe('VectorSearchService', () => {
  test('should find similar documents', async () => {
    const results = await vectorSearchService.searchByText('login test');
    expect(results.length).toBeGreaterThan(0);
  });
});
```

### Integration Tests

```javascript
// Test full pipeline
describe('RAG Pipeline', () => {
  test('should enhance test case generation', async () => {
    const userStory = { title: 'User login', description: '...' };
    const result = await ragService.executePipeline(userStory);

    expect(result.success).toBe(true);
    expect(result.results.length).toBeGreaterThan(0);
  });
});
```

### Performance Benchmarks

- Measure latency for each pipeline stage
- Compare generation quality with/without RAG
- Monitor OpenAI API usage and costs

## Future Enhancements

### Advanced Features

1. **Multi-tenant Support** - Isolate knowledge bases by organization
2. **Feedback Loop** - Learn from user corrections and ratings
3. **Custom Embeddings** - Fine-tuned models for test case domain
4. **Graph-based Retrieval** - Semantic relationships between test cases
5. **Real-time Updates** - Streaming ingestion for new test cases

### Scalability Improvements

1. **Vector Database** - MongoDB Atlas Vector Search or Pinecone
2. **Caching Layer** - Redis for frequent queries and embeddings
3. **Distributed Processing** - Queue-based ingestion for large datasets
4. **Index Optimization** - Hierarchical indexing for faster search

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Check MONGODB_URI environment variable
   - Ensure MongoDB is running and accessible
   - Verify network connectivity

2. **Embedding Generation Failed**
   - Verify OPENAI_API_KEY is set and valid
   - Check API rate limits and quotas
   - Ensure sufficient credits for embedding calls

3. **Low Quality Results**
   - Rebuild BM25 index: `await bm25KeywordSearchService.buildIndex()`
   - Check data quality in knowledge base
   - Adjust search parameters and weights

4. **Slow Performance**
   - Monitor MongoDB query performance
   - Check embedding cache hit rates
   - Consider index optimization

### Debug Commands

```javascript
// Test pipeline
const testResult = await ragService.runPipelineTest();

// Check health
const health = await ragService.getHealthStats();

// Rebuild indexes
await ragService.rebuildIndexes();
```

## Conclusion

The RAG pipeline significantly enhances the test case generation system by providing contextual awareness and domain-specific knowledge. The modular architecture allows for easy maintenance, testing, and future enhancements while maintaining backward compatibility with existing functionality.
  content: String,              // Full searchable content
  testCaseData: Object,         // Structured test case data
  embeddings: [Number],         // OpenAI embeddings vector
  embeddingModel: String,       // Model used for embeddings
  approvalStatus: String,       // 'approved', 'pending', 'rejected'
  qualityScore: Number,         // 0-100 quality rating
  usageCount: Number,           // Retrieval frequency
  tags: [String],               // Search tags
  createdAt: Date,
  updatedAt: Date
}
```

## API Endpoints

### Test Case Generation with RAG

```
POST /api/testcases/generate
Content-Type: application/json

{
  "userId": "user123",
  "title": "User login functionality",
  "description": "As a user, I want to log in...",
  "acceptanceCriteria": ["User can enter credentials", "..."],
  "options": {
    "enableRAG": true,
    "ragSearchMethod": "hybrid",
    "ragMaxResults": 5,
    "ragUseReranking": true
  }
}
```

### RAG Health Check

```
GET /api/rag/health
```

Response:
```json
{
  "status": "healthy",
  "components": {
    "vectorSearch": { "totalDocuments": 150, "embeddingCoverage": 95.2 },
    "keywordSearch": { "isBuilt": true, "documentCount": 150 },
    "hybridSearch": { "hybridReady": true }
  }
}
```

### Data Ingestion

```
POST /api/rag/ingest
Content-Type: application/json

{
  "limit": 100,
  "offset": 0,
  "batchSize": 10
}
```

### Manual RAG Query

```
POST /api/rag/query
Content-Type: application/json

{
  "userStory": {
    "title": "Shopping cart checkout",
    "description": "As a customer...",
    "acceptanceCriteria": [...]
  },
  "options": {
    "searchMethod": "hybrid",
    "maxResults": 5
  }
}
```

## Pipeline Flow

### 1. Query Preprocessing

**Input:** User story (title, description, acceptance criteria)

**Process:**
- Extract entities and intent using LLM analysis
- Infer domain from content keywords
- Expand query with synonyms and domain terms
- Generate search filters

**Output:**
```javascript
{
  originalQuery: "full text",
  analysis: {
    intent: "purchase_product",
    entities: ["cart", "checkout", "payment"],
    domain: "e-commerce",
    testTypes: ["e2e", "integration"]
  },
  expandedQuery: "expanded search text",
  searchTerms: { semantic, keywords, hybrid, filters },
  filters: { domain: "e-commerce", approvalStatus: "approved" }
}
```

### 2. Search Methods

#### Vector Search
- Generate embeddings for query using OpenAI text-embedding-3-small
- Find similar documents using cosine similarity
- Return top-k results with similarity scores

#### BM25 Keyword Search
- Tokenize query and search terms
- Calculate BM25 scores for all documents
- Return results ranked by relevance

#### Hybrid Search
- Execute both vector and keyword search in parallel
- Combine results using weighted scoring or RRF
- Apply diversity penalty for domain/type balance

### 3. Reranking

**Rule-based Scoring:**
- Quality score (based on approval status, usage, recency)
- Relevance score (keyword matches, semantic similarity)
- Combined final score with configurable weights

**Optional Cross-encoder:**
- Use OpenAI GPT for pairwise relevance assessment
- More accurate but slower and more expensive

### 4. Context Preparation

**Consolidation:**
- Remove duplicates (similarity > 0.85)
- Limit to top N results
- Generate summary of findings

**Context Assembly:**
- Format retrieved test cases for LLM consumption
- Include titles, content snippets, and structured data
- Estimate token usage

## Integration Points

### Orchestration Service

The RAG pipeline integrates into the existing test case generation workflow:

```javascript
// Phase 1: Create story
const story = await storyService.createStory(userId, title, description, acceptanceCriteria);

// Phase 1.5: RAG Retrieval (optional)
if (options.enableRAG) {
  const ragResult = await ragService.executePipeline(userStory, options);
  ragContext = ragResult.context;
}

// Phase 2: Generate with LLM (enhanced with RAG context)
const generatedCases = await llmService.generateTestCases(
  title, description, acceptanceCriteria, ragContext
);
```

### LLM Service Enhancement

The LLM prompt is augmented with retrieved examples:

```
Here are some relevant test cases from similar user stories:

Example 1: Successful login with valid credentials
Content: User enters username and password, clicks login...
Type: POSITIVE

Example 2: Login with invalid password
Content: User enters wrong password, sees error message...
Type: NEGATIVE

[Original prompt continues...]
```

## Configuration

### Environment Variables

```bash
# MongoDB
MONGODB_URI=mongodb://localhost:27017/testcase_rag

# OpenAI (for embeddings and optional cross-encoder)
OPENAI_API_KEY=sk-...

# RAG Pipeline Settings
RAG_DEFAULT_SEARCH_METHOD=hybrid
RAG_DEFAULT_MAX_RESULTS=5
RAG_USE_RERANKING=true
RAG_EMBEDDING_MODEL=text-embedding-3-small
```

### Initialization

The RAG pipeline initializes on server startup:

```javascript
// server.js
const { initializeRAG } = require('./rag_pipeline');
await initializeRAG(); // Connects MongoDB and builds indexes
```

## Performance Targets

| Component | Target | Current Implementation |
|-----------|--------|----------------------|
| Query Preprocessing | <500ms | LLM analysis + rule-based expansion |
| Vector Search | <200ms | Cosine similarity on indexed embeddings |
| BM25 Search | <100ms | In-memory index with natural library |
| Hybrid Search | <300ms | Parallel execution + combination |
| Reranking | <200ms | Rule-based scoring |
| Total Pipeline | <1000ms | End-to-end with 5 results |

## Monitoring & Analytics

### Health Checks

- MongoDB connection status
- Index build status and document counts
- Embedding coverage percentage
- Search performance metrics

### Usage Tracking

- Query frequency and success rates
- Retrieved document usage counts
- Generation outcome correlation
- Performance bottlenecks

## Data Ingestion Workflow

### Initial Migration

```javascript
// Migrate existing test cases from PostgreSQL
const result = await ingestionService.ingestTestCases({
  limit: 1000,
  batchSize: 10
});

console.log(`Ingested: ${result.ingested}, Skipped: ${result.skipped}`);
```

### Domain Inference

Automatic domain detection based on keywords:

```javascript
const domainKeywords = {
  'e-commerce': ['shopping', 'cart', 'product', 'order'],
  'banking': ['account', 'transaction', 'balance'],
  'healthcare': ['patient', 'medical', 'appointment']
};
```

### Incremental Updates

- New test cases automatically ingested
- Embeddings generated in background
- Indexes updated incrementally

## Frontend Integration

### Dashboard Screen

A new React component displays RAG retrieval results:

```jsx
// pages/RAGDashboard.jsx
const RAGDashboard = () => {
  const [ragResults, setRagResults] = useState([]);

  const handleRAGQuery = async (userStory) => {
    const response = await fetch('/api/rag/query', {
      method: 'POST',
      body: JSON.stringify({ userStory })
    });
    const results = await response.json();
    setRagResults(results);
  };

  return (
    <div>
      <h2>RAG Retrieval Results</h2>
      {ragResults.map(result => (
        <div key={result.document.id}>
          <h3>{result.document.title}</h3>
          <p>Score: {result.score}</p>
          <p>Domain: {result.document.domain}</p>
        </div>
      ))}
    </div>
  );
};
```

## Testing & Validation

### Unit Tests

```javascript
// Test individual components
describe('VectorSearchService', () => {
  test('should find similar documents', async () => {
    const results = await vectorSearchService.searchByText('login test');
    expect(results.length).toBeGreaterThan(0);
  });
});
```

### Integration Tests

```javascript
// Test full pipeline
describe('RAG Pipeline', () => {
  test('should enhance test case generation', async () => {
    const userStory = { title: 'User login', description: '...' };
    const result = await ragService.executePipeline(userStory);

    expect(result.success).toBe(true);
    expect(result.results.length).toBeGreaterThan(0);
  });
});
```

### Performance Benchmarks

- Measure latency for each pipeline stage
- Compare generation quality with/without RAG
- Monitor OpenAI API usage and costs

## Future Enhancements

### Advanced Features

1. **Multi-tenant Support** - Isolate knowledge bases by organization
2. **Feedback Loop** - Learn from user corrections and ratings
3. **Custom Embeddings** - Fine-tuned models for test case domain
4. **Graph-based Retrieval** - Semantic relationships between test cases
5. **Real-time Updates** - Streaming ingestion for new test cases

### Scalability Improvements

1. **Vector Database** - MongoDB Atlas Vector Search or Pinecone
2. **Caching Layer** - Redis for frequent queries and embeddings
3. **Distributed Processing** - Queue-based ingestion for large datasets
4. **Index Optimization** - Hierarchical indexing for faster search

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Check MONGODB_URI environment variable
   - Ensure MongoDB is running and accessible
   - Verify network connectivity

2. **Embedding Generation Failed**
   - Verify OPENAI_API_KEY is set and valid
   - Check API rate limits and quotas
   - Ensure sufficient credits for embedding calls

3. **Low Quality Results**
   - Rebuild BM25 index: `await bm25KeywordSearchService.buildIndex()`
   - Check data quality in knowledge base
   - Adjust search parameters and weights

4. **Slow Performance**
   - Monitor MongoDB query performance
   - Check embedding cache hit rates
   - Consider index optimization

### Debug Commands

```javascript
// Test pipeline
const testResult = await ragService.runPipelineTest();

// Check health
const health = await ragService.getHealthStats();

// Rebuild indexes
await ragService.rebuildIndexes();
```

## Conclusion

The RAG pipeline significantly enhances the test case generation system by providing contextual awareness and domain-specific knowledge. The modular architecture allows for easy maintenance, testing, and future enhancements while maintaining backward compatibility with existing functionality.