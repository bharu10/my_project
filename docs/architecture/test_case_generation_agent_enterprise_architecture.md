# 🏛️ Test Case Generation Agent Enterprise Architecture

**Version**: 2.1  
**Last Updated**: May 3, 2026  
**Status**: Production Ready  
**Audience**: Architects, Lead Developers, QA Engineers, DevOps

---

## 📑 Table of Contents

1. [Executive Summary](#executive-summary)
2. [Architecture Overview](#architecture-overview)
3. [System Components](#system-components)
4. [Data Flow Architecture](#data-flow-architecture)
5. [Technology Stack](#technology-stack)
6. [API Endpoints](#api-endpoints)
7. [Integration Patterns](#integration-patterns)
8. [Performance & Scalability](#performance--scalability)
9. [Related Modules](#related-modules)

---

## 📊 Executive Summary

### Business Objectives
- **Automated Test Generation**: Convert user stories into comprehensive test cases using LLM intelligence
- **Quality Assurance**: Apply multi-factor confidence scoring (50% LLM + 50% rules-based)
- **Intelligent Scenario Generation**: Create diverse, non-duplicate test scenarios
- **Enterprise Reliability**: 6-phase orchestration pipeline with validation gates
- **Knowledge Reuse**: Leverage existing test cases via RAG pipeline
- **Quality Evaluation**: Measure and report on test quality metrics

### Key Features
- Intelligent test case generation from user stories
- Acceptance criteria mapping and validation
- Scenario diversity detection and duplicate filtering
- Fuzzy matching for similarity detection
- Multi-format export (Excel, JSON, CSV)
- Request tracking and audit trail logging
- **NEW**: RAG pipeline integration for similar case retrieval
- **NEW**: DeepEval integration for quality scoring

### Target Outcomes
- 95%+ test case generation success rate
- <5 second generation time per story
- Actionable confidence scores for QA teams
- Full traceability of generation pipeline
- **NEW**: Improved quality through RAG-informed generation
- **NEW**: Quantified quality metrics via DeepEval

---

## 🏗️ Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER                                │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │           Test Case Generation Interface                     │   │
│  │  • Form Input (Title, Description, Acceptance Criteria)     │   │
│  │  • Results Display with Confidence Scores                   │   │
│  │  • Export Options (Excel, JSON, CSV)                        │   │
│  │  • Test Case Management (Edit, Delete)                      │   │
│  └──────────────────────────────────────────────────────────────┘   │
└────────────────────────────┬─────────────────────────────────────────┘
                             │ REST API + JWT Auth
┌────────────────────────────┼─────────────────────────────────────────┐
│                  API GATEWAY & Middleware Layer                       │
│  • Rate Limiting: 100 req/15min per IP                               │
│  • JWT Authentication & Authorization                                │
│  • Request ID Tracking (UUID)                                        │
│  • Joi Input Validation                                              │
└────────────────────────────┬─────────────────────────────────────────┘
                             │
┌────────────────────────────┼─────────────────────────────────────────┐
│              BACKEND SERVICE LAYER (Node.js/Express)                  │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐   │
│  │        Test Case Controller & Routes                          │   │
│  │  Routes:                                                      │   │
│  │  • POST /api/testcases/generate - Generate test cases        │   │
│  │  • GET /api/testcases/:storyId - Get test cases for story    │   │
│  │  • GET /api/testcases/:storyId/:id - Get single test case    │   │
│  │  • PUT /api/testcases/:id - Update test case                 │   │
│  │  • DELETE /api/testcases/:id - Delete test case              │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                             │                                         │
│  ┌──────────────────────────▼───────────────────────────────────┐   │
│  │     6-Phase Orchestration Pipeline                           │   │
│  │  (orchestrationService.js)                                   │   │
│  │                                                              │   │
│  │  Phase 1: Parse & Validate Input                            │   │
│  │    └─ Extract title, description, acceptance criteria      │   │
│  │                                                              │   │
│  │  Phase 2: Generate Initial Test Cases (LLM)               │   │
│  │    └─ Call OpenAI/Azure OpenAI with prompt engineering    │   │
│  │                                                              │   │
│  │  Phase 3: Map to Acceptance Criteria                        │   │
│  │    └─ Ensure coverage of all criteria                      │   │
│  │                                                              │   │
│  │  Phase 4: Validate Scenario Diversity                       │   │
│  │    └─ Detect similar/duplicate scenarios                   │   │
│  │    └─ Optional RAG retrieval for similar cases (if enabled) │   │
│  │                                                              │   │
│  │  Phase 5: Apply Confidence Scoring                          │   │
│  │    └─ LLM score (50%) + Rules-based score (50%)            │   │
│  │                                                              │   │
│  │  Phase 6: Generate Validation Report                        │   │
│  │    └─ Completeness, compliance, confidence metrics         │   │
│  │                                                              │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                             │                                         │
│  ┌──────────────────────────▼───────────────────────────────────┐   │
│  │      Service Layer Components                               │   │
│  │                                                              │   │
│  │  • testcaseService.js                                       │   │
│  │    - CRUD operations for test cases                         │   │
│  │    - Database query optimization                            │   │
│  │                                                              │   │
│  │  • llmService.js                                            │   │
│  │    - OpenAI/Azure OpenAI integration                        │   │
│  │    - Prompt engineering & parameter tuning                  │   │
│  │    - Error handling & retries                               │   │
│  │                                                              │   │
│  │  • ruleEngineService.js                                     │   │
│  │    - Scenario diversity rules                               │   │
│  │    - Fuzzy matching for duplicates                          │   │
│  │    - Confidence scoring algorithms                          │   │
│  │                                                              │   │
│  │  • exportService.js                                         │   │
│  │    - Excel export (xlsx format)                             │   │
│  │    - JSON export with metadata                              │   │
│  │    - CSV export with formatting                             │   │
│  │                                                              │   │
│  │  • storyService.js                                          │   │
│  │    - User story management                                  │   │
│  │    - Story-to-testcase mapping                              │   │
│  │                                                              │   │
│  │  • ragCacheService.js (Optional Enhancement)               │   │
│  │    - Cache RAG retrieval results                            │   │
│  │    - Context reuse across generations                       │   │
│  │                                                              │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐   │
│  │     Data Persistence & Analytics                             │   │
│  │                                                              │   │
│  │  • PostgreSQL (Primary Database)                            │   │
│  │    - test_cases table                                       │   │
│  │    - user_stories table                                     │   │
│  │    - generation_logs table                                  │   │
│  │                                                              │   │
│  │  • Redis (Optional Caching)                                 │   │
│  │    - Generation cache (TTL: 24h)                            │   │
│  │    - Session management                                     │   │
│  │                                                              │   │
│  │  • Winston Logger                                           │   │
│  │    - Structured JSON logging                                │   │
│  │    - Request ID tracking                                    │   │
│  │                                                              │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                                                                       │
└───────────────────────────────────────────────────────────────────────┘
          │                                          │
          ▼                                          ▼
    ┌──────────────┐                         ┌──────────────┐
    │  OpenAI API  │                         │ Azure OpenAI │
    │  (GPT-4,     │                         │    (GPT-4,   │
    │  3.5-turbo)  │                         │  3.5-turbo)  │
    └──────────────┘                         └──────────────┘
```

---

## 🔧 System Components

### 1. Frontend Components (`frontend/src/`)

#### **Test Case Generator**
- `pages/HomePage.jsx` - Main dashboard with generator entry point
- `components/TestCaseGenerator/GeneratorForm.jsx` - Form for user story input
- `components/TestCases/TestCaseTable.jsx` - Results display table
- `components/ConfidenceBadge.jsx` - Confidence score visualization
- `components/ExportButton.jsx` - Multi-format export functionality

#### **State Management**
- `store/testcaseGeneratorStore.js` - Zustand store for form state
- `store/testcaseStore.js` - Zustand store for test case results
- `store/authStore.js` - User authentication state

### 2. Backend Components (`backend/src/`)

#### **Controllers** (`testcase_generator/controllers/`)
- `testcaseController.js` - HTTP request handlers
  - `generateTestCases()` - Main generation endpoint
  - `getTestCases()` - Retrieve test cases
  - `getTestCase()` - Get single test case
  - `updateTestCase()` - Edit test case
  - `deleteTestCase()` - Remove test case

#### **Services** (`testcase_generator/services/`)
- `testcaseService.js` - Data access layer
  - CRUD operations
  - Database queries
  - Pagination logic

#### **Core Services** (`services/`)
- `orchestrationService.js` - 6-phase pipeline orchestrator
- `llmService.js` - LLM integration (OpenAI/Azure)
- `ruleEngineService.js` - Validation rules & scoring
- `exportService.js` - Multi-format export
- `storyService.js` - Story management
- `scoringService.js` - Confidence score calculation

#### **Routes** (`testcase_generator/routes/`)
- `testcaseRoutes.js` - Express routes

#### **Middleware** (`middleware/`)
- `authMiddleware.js` - JWT validation
- `rateLimiter.js` - Rate limiting
- `validationMiddleware.js` - Input validation
- `errorHandler.js` - Error handling

#### **Models** (`models/`)
- `TestCase` - Mongoose/Sequelize model
- `UserStory` - Story model

#### **Validators** (`validators/`)
- `schemas.js` - Joi validation schemas

---

## 📊 Data Flow Architecture

### Generation Flow (User Story → Test Cases)
```
1. User submits story form
   ↓
2. Frontend validates & sends to /api/testcases/generate
   ↓
3. Backend validates JWT token + rate limit check
   ↓
4. Orchestration Service starts 6-phase pipeline:
   
   Phase 1: Parse Input
   - Extract: title, description, acceptance_criteria, options
   
   Phase 2: Generate via LLM
   - Prompt engineering with few-shot examples
   - Call OpenAI/Azure with retry logic
   - Parse structured response
   
   Phase 3: Map Criteria
   - Match generated steps to acceptance criteria
   - Ensure complete coverage
   
   Phase 4: Validate Diversity
   - Fuzzy matching between scenarios
   - Remove near-duplicates
   
   Phase 5: Calculate Confidence
   - LLM confidence score (from model)
   - Rules-based score (completeness, coverage)
   - Combined score: (0.5 * llm_score) + (0.5 * rules_score)
   
   Phase 6: Generate Report
   - Validation metrics
   - Quality summary
   
5. Save to PostgreSQL
6. Return (with confidence scores) to frontend
7. Frontend displays results with export options
```

### Retry & Error Handling
```
LLM Call Failure
   ↓
Retry with exponential backoff (3 attempts)
   ↓
If all fail: Return cached version or error response
   ↓
Log to Winston with request ID for debugging
```

---

## 🔌 API Endpoints

### Test Case Generation
```
POST /api/testcases/generate
Headers: Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

Body:
{
  "title": "User login functionality",
  "description": "As a user, I want to log in with email and password",
  "acceptanceCriteria": [
    "Email validation should be enforced",
    "Password must be at least 8 characters",
    "System should show error on invalid credentials"
  ],
  "options": {
    "enableRAG": false,
    "framework": "Cypress",
    "language": "JavaScript"
  }
}

Response:
{
  "success": true,
  "data": {
    "storyId": "story_uuid_123",
    "testCases": [
      {
        "id": "tc_001",
        "title": "Valid login with correct credentials",
        "steps": [...],
        "expectedResult": "User redirected to dashboard",
        "confidenceScore": 0.87
      },
      ...
    ],
    "confidenceReport": {
      "avgConfidenceScore": 0.85,
      "passRate": 0.95,
      "validationSummary": {...}
    },
    "metadata": {
      "generationTime": 4200,
      "phaseDurations": {...}
    }
  },
  "meta": {
    "requestId": "req_uuid_456",
    "generatedAt": "2026-04-15T10:30:00Z"
  }
}
```

### Retrieve Test Cases
```
GET /api/testcases/:storyId?limit=20&offset=0
Headers: Authorization: Bearer <JWT_TOKEN>

Response:
{
  "success": true,
  "data": [...test cases array...],
  "pagination": {
    "total": 12,
    "limit": 20,
    "offset": 0
  }
}
```

### Export Test Cases
```
POST /api/export/testcases
Headers: Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

Body:
{
  "storyId": "story_uuid_123",
  "format": "excel" | "json" | "csv",
  "testcaseIds": ["tc_001", "tc_002"] // optional; exports all if empty
}

Response:
{
  "success": true,
  "downloadUrl": "https://api.example.com/downloads/export_abc123.xlsx"
}
```

---

## 🔐 Security Architecture

- **Authentication**: JWT tokens with 60-minute expiry
- **Authorization**: Role-based access control (User, Admin)
- **Input Validation**: Joi schemas on all API endpoints
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Logging**: All requests logged with request ID for audit trails
- **CORS**: Configured for frontend domain only

---

## 📈 Performance & Scalability

| Metric | Target | Current Implementation |
|--------|--------|----------------------|
| Single Generation | <5s | ~4.2s average |
| Batch (100 stories) | <5 min | Supported via async queue |
| API Response Time | <200ms | <150ms median |
| Database Queries | Optimized | Connection pooling enabled |
| Concurrent Users | 1000+ | Horizontal scaling ready |

---

## 🔄 Integration Patterns

### RAG Integration (Optional)
- DeepEval quality gates pre-export
- RAG-enriched context for complex stories
- Feedback loop for RAG model optimization

### External Integrations
- OpenAI API for GPT-4 generation
- Azure OpenAI (alternative)
- PostgreSQL for persistence
- Redis for caching (optional)

---

## 📝 Deployment Guide

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- OpenAI/Azure OpenAI API key

### Environment Variables
```env
# LLM Configuration
OPENAI_API_KEY=sk-...
AZURE_OPENAI_KEY=...
AZURE_OPENAI_ENDPOINT=...

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/testcase_gen
REDIS_URL=redis://localhost:6379 (optional)

# Auth
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRE=60m

# Server
PORT=3000
NODE_ENV=production
```

### Deployment Steps
1. Install dependencies: `npm install`
2. Set environment variables
3. Run migrations: `npm run migrate`
4. Start server: `npm start`
5. Verify health: `GET /health`

---

## 🔗 Related Modules

This test case generation module is part of a larger platform with the following complementary modules:

### 📄 Test Script Generator
Automatically generates executable test scripts in Python, JavaScript, or Playwright format.
- **Architecture**: [Test Script Generator Architecture](./test_script_generator_enterprise_architecture.md)
- **Location**: `backend/src/testscript_generator/`
- **API Endpoint**: `POST /api/testscripts/generate`

### 📋 Feature Generator
Generates Gherkin/BDD feature files for behavior-driven testing.
- **Architecture**: [Feature File Generator Architecture](./featurefile_scriptgenerator_enterprise_architecture.md)
- **Location**: `backend/src/feature_generator/`
- **API Endpoint**: `POST /api/features/generate`

### 🤖 No-Code Automation Generator
Creates visual test automation workflows without code.
- **Architecture**: [No-Code Automation Architecture](./no_code_automation_enterprise_architecture.md)
- **Location**: `backend/src/no_code_automation_generator/`
- **API Endpoint**: `POST /api/automation/generate`

### 🔍 RAG Pipeline
Retrieves similar test cases from MongoDB knowledge base to inform generation.
- **Architecture**: [RAG Pipeline Architecture](./rag_pipeline_mongodb_enterprise_architecture.md)
- **Location**: `backend/src/rag_pipeline/`
- **Database**: MongoDB Atlas
- **API Endpoint**: `POST /api/rag/search`

### 📊 DeepEval Integration
Evaluates test case quality using the DeepEval framework.
- **Architecture**: [DeepEval Architecture](./deepeval_enterprise_architecture.md)
- **Location**: `backend/src/deepeval/`
- **API Endpoint**: `POST /api/deepeval/evaluate`

---

**Last Updated**: May 3, 2026  
**Status**: ✅ Production Ready with latest modules integrated
