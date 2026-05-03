# Test Case Generation Agent - Backend API

A production-ready Node.js/Express API for AI-powered test automation including test case generation, test script generation, feature file generation, and no-code automation workflows.

**Version:** 1.1.0  
**Last Updated:** May 3, 2026  
**Status:** Production Ready

## Features

✅ **Multi-Modal Test Generation**
- LLM-powered test case generation from user stories
- Automated test script generation (Python, JavaScript, Playwright)
- Gherkin/BDD feature file generation
- No-code automation workflow creation
- OpenAI (GPT-4, GPT-3.5-turbo) | Azure OpenAI | Groq support
- Configurable models and parameters
- Fallback error handling

✅ **RAG Pipeline & Knowledge Management**
- MongoDB knowledge base for similar test cases
- Vector search using OpenAI embeddings
- BM25 keyword search for full-text matching
- Hybrid search combining vector + keyword
- Result reranking with optional cross-encoder
- Test case deduplication and consolidation

✅ **Quality Evaluation & Metrics**
- DeepEval framework integration for LLM evaluation
- Test case quality scoring
- Coherence and relevance metrics
- Custom evaluation metrics
- Detailed evaluation reports

✅ **Intelligent Test Case Generation**
- 6-phase orchestration workflow
- Acceptance criteria mapping
- Scenario diversity validation
- Duplicate detection with fuzzy matching
- Confidence scoring (50% LLM + 50% rules-based)

✅ **Security & Authentication**
- JWT tokens (60m access, 7d refresh)
- Bcrypt password hashing (10 rounds)
- Role-based access control
- Rate limiting (100 req/15min per IP)
- Input validation with Joi

✅ **Enterprise Features**
- Multi-format export (Excel, JSON, CSV)
- Request ID tracking for debugging
- Winston logging with JSON format
- PostgreSQL database with ACID compliance
- MongoDB for knowledge management
- Optional Redis caching layer
- Database connection pooling
- Bull job queue for async tasks

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Configure .env with your settings
# - Database connection details
# - LLM API keys (OpenAI or Azure OpenAI)
# - JWT secrets
```

### Running the Server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start

# Server will start on http://localhost:3000
```

### Verify Installation

```bash
# Health check
curl http://localhost:3000/health

# API info
curl http://localhost:3000/api/info
```

## API Endpoints

### Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/signup` | Register new user | None |
| POST | `/login` | Login user | None |
| POST | `/refresh` | Refresh access token | None |
| GET | `/me` | Get current profile | ✅ |
| PUT | `/profile` | Update profile | ✅ |
| POST | `/logout` | Logout user | ✅ |

### Test Cases (`/api/testcases`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/generate` | Generate test cases from story | ✅ |
| GET | `/story/:storyId` | Get test cases for story | ✅ |
| GET | `/story/:storyId/:testcaseId` | Get specific test case | ✅ |
| PUT | `/story/:storyId/:testcaseId` | Update test case | ✅ |
| DELETE | `/story/:storyId/:testcaseId` | Delete test case | ✅ |
| POST | `/story/:storyId/:testcaseId/validate` | Re-validate test case | ✅ |

### Test Scripts (`/api/testscripts`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/generate` | Generate test scripts | ✅ |
| POST | `/validate` | Validate script syntax | ✅ |
| GET | `/templates` | Get available templates | ✅ |
| GET | `/languages` | Get supported languages | None |

### Feature Files (`/api/features`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/generate` | Generate feature files | ✅ |
| POST | `/validate` | Validate Gherkin syntax | ✅ |
| GET | `/scenarios` | Get scenario templates | ✅ |

### No-Code Automation (`/api/automation`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/generate` | Generate automation workflows | ✅ |
| POST | `/preview` | Preview automation flow | ✅ |
| POST | `/export` | Export as code/JSON | ✅ |
| GET | `/templates` | Get workflow templates | ✅ |

### RAG Pipeline (`/api/rag`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/ingest` | Ingest test cases to KB | ✅ |
| POST | `/search` | Hybrid search knowledge base | ✅ |
| GET | `/similar` | Find similar test cases | ✅ |
| POST | `/manage` | Manage knowledge documents | ✅ |
| GET | `/stats` | RAG pipeline statistics | ✅ |

### DeepEval (`/api/deepeval`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/evaluate` | Evaluate test case quality | ✅ |
| GET | `/metrics` | Get evaluation metrics | ✅ |
| POST | `/configure` | Configure evaluators | ✅ |
| GET | `/reports` | Get evaluation reports | ✅ |

### Stories (`/api/stories`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Get all user stories | ✅ |
| GET | `/:storyId` | Get specific story | ✅ |
| DELETE | `/:storyId` | Delete story | ✅ |

### Export (`/api/export`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/excel` | Export to Excel (.xlsx) | ✅ |
| POST | `/json` | Export to JSON file | ✅ |
| POST | `/csv` | Export to CSV file | ✅ |
| GET | `/history` | Get export history | ✅ |

### Configuration (`/api/config`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/llm` | Get LLM configuration | ✅ |
| POST | `/update` | Update configuration | ✅ |
| GET | `/models` | Get available models | None |

## Example Usage

### 1. Sign up

```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!",
    "organization": "QA Team"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### 3. Generate Test Cases

```bash
curl -X POST http://localhost:3000/api/testcases/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {accessToken}" \
  -d '{
    "title": "User Registration",
    "description": "Users should be able to register with email and password",
    "acceptanceCriteria": [
      "User can enter email and password",
      "System validates email format",
      "Password must be at least 8 characters",
      "User receives confirmation email"
    ]
  }'
```

### 4. Get Test Cases

```bash
curl http://localhost:3000/api/testcases/story/{storyId} \
  -H "Authorization: Bearer {accessToken}"
```

### 5. Export Test Cases

```bash
curl -X POST http://localhost:3000/api/export/excel \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {accessToken}" \
  -d '{ "storyId": "{storyId}" }' \
  --output test-cases.xlsx
```

## Configuration

### Environment Variables

Key variables in `.env`:

```
# Server
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=testcase_generator
DB_USER=postgres
DB_PASSWORD=postgres

# LLM
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4

# Security
JWT_SECRET=your-secret-key
JWT_EXPIRY=3600
```

See [.env.example](.env.example) for complete configuration template.

## Directory Structure

```
backend/src/
├── controllers/
│   ├── authController.js          # Auth endpoints
│   ├── testcaseController.js      # Test case endpoints
│   ├── storyController.js         # Story endpoints
│   ├── configController.js        # Config endpoints
│   ├── exportController.js        # Export endpoints
│   └── importController.js        # Import endpoints
│
├── routes/
│   ├── authRoutes.js              # Auth routing
│   ├── testcaseRoutes.js          # Test case routing
│   ├── storyRoutes.js             # Story routing
│   ├── ragRoutes.js               # RAG pipeline routing
│   ├── ragManagementRoutes.js     # RAG management
│   ├── configRoutes.js            # Config routing
│   └── exportRoutes.js            # Export routing
│
├── services/
│   ├── authService.js             # JWT, bcrypt authentication
│   ├── llmService.js              # LLM provider integration
│   ├── testcaseService.js         # Test case CRUD
│   ├── storyService.js            # User story management
│   ├── orchestrationService.js    # 6-phase generation pipeline
│   ├── ruleEngineService.js       # Validation rules
│   ├── scoringService.js          # Confidence scoring
│   ├── exportService.js           # Multi-format export
│   ├── ragCacheService.js         # Redis caching
│   └── promptService.js           # Prompt engineering
│
├── testcase_generator/            # Test case generation module
│   ├── services/                  # Generation services
│   ├── validators/                # Validation rules
│   └── utils/                     # Helper functions
│
├── testscript_generator/          # Test script generation module
│   ├── routes/                    # Script endpoints
│   ├── services/                  # Python/JS generation
│   └── templates/                 # Code templates
│
├── feature_generator/             # Feature file generation module
│   ├── routes/                    # Feature endpoints
│   ├── services/                  # Gherkin generation
│   └── validators/                # BDD validation
│
├── no_code_automation_generator/  # No-code automation module
│   ├── routes/                    # Automation endpoints
│   ├── services/                  # Workflow generation
│   └── models/                    # Automation models
│
├── rag_pipeline/                  # RAG pipeline module
│   ├── config/                    # MongoDB config
│   ├── models/                    # Mongoose schemas
│   ├── services/                  # RAG orchestration
│   │   ├── ragService.js
│   │   ├── ingestionService.js
│   │   ├── vectorSearchService.js
│   │   ├── bm25KeywordSearchService.js
│   │   ├── hybridSearchService.js
│   │   ├── rerankingService.js
│   │   └── summaryDeduplicationService.js
│   ├── routes/                    # RAG endpoints
│   └── index.js                   # Module initialization
│
├── deepeval/                      # DeepEval integration module
│   ├── config/                    # DeepEval configuration
│   ├── evaluators/                # Custom evaluators
│   ├── metrics/                   # Evaluation metrics
│   ├── services/                  # Evaluation services
│   ├── routes/                    # Evaluation endpoints
│   └── middleware/                # Evaluation middleware
│
├── middleware/
│   ├── errorHandler.js            # Error handling
│   ├── rateLimiter.js             # Rate limiting
│   ├── authMiddleware.js          # JWT validation
│   └── requestLogger.js           # Request logging
│
├── validators/                    # Joi validation schemas
│   ├── authValidator.js
│   ├── testcaseValidator.js
│   └── storyValidator.js
│
├── models/
│   ├── User.js                    # User model
│   ├── Story.js                   # User story model
│   └── TestCase.js                # Test case model
│
├── config/
│   └── database.js                # PostgreSQL connection
│
├── utils/
│   ├── logger.js                  # Winston logging
│   ├── errorHandler.js            # Error utilities
│   └── constants.js               # Constants
│
├── app.js                         # Express app setup
└── server.js                      # Server startup
```

## Module Documentation

### 1. Test Case Generator
Core module for generating test cases using LLM + rule-based validation.
- **Location**: `src/testcase_generator/`
- **Key Services**: `orchestrationService.js`, `ruleEngineService.js`, `scoringService.js`
- **Workflow**: 6-phase pipeline with validation gates

### 2. Test Script Generator
Generates executable test scripts in multiple languages.
- **Location**: `src/testscript_generator/`
- **Supported Languages**: Python, JavaScript/Node.js, Playwright
- **Features**: Template-based generation, syntax validation, syntax highlighting

### 3. Feature Generator
Generates Gherkin/BDD feature files for behavior-driven testing.
- **Location**: `src/feature_generator/`
- **Formats**: Cucumber (Java, Ruby), Behave (Python)
- **Features**: Scenario templates, keyword validation, readability optimization

### 4. No-Code Automation Generator
Creates visual automation workflows without writing code.
- **Location**: `src/no_code_automation_generator/`
- **Features**: Drag-drop UI, visual scripts, multi-format export (Python, JS, JSON)

### 5. RAG Pipeline
Retrieval-Augmented Generation using MongoDB knowledge base.
- **Location**: `src/rag_pipeline/`
- **Database**: MongoDB Atlas
- **Search Types**: Vector search, BM25, hybrid search
- **Features**: Ingestion, reranking, deduplication

### 6. DeepEval Integration
LLM evaluation framework for quality assurance.
- **Location**: `src/deepeval/`
- **Evaluators**: Relevance, coherence, correctness, diversity
- **Outputs**: Quality scores, detailed reports

## Architecture

```
┌─────────────┐
│  Client/UI  │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────┐
│     Express Middleware Chain        │
│  ├─ CORS & Body Parser              │
│  ├─ Request ID Tracking             │
│  ├─ Rate Limiter                    │
│  ├─ Auth Token Validation           │
│  ├─ Request Validation (Joi)        │
│  └─ Error Handler                   │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│        Route Controllers            │
│  ├─ authController                  │
│  ├─ testcaseController              │
│  ├─ storyController                 │
│  └─ exportController                │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│     Business Logic Services         │
│  ├─ authService (JWT, bcrypt)       │
│  ├─ llmService (OpenAI/Azure)       │
│  ├─ ruleEngineService (4 rules)     │
│  ├─ scoringService (confidence)     │
│  ├─ testcaseService (CRUD)          │
│  ├─ orchestrationService (pipeline) │
│  ├─ storyService (stories)          │
│  └─ exportService (Excel/JSON/CSV)  │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│         Data Layer                  │
│  ├─ PostgreSQL Database             │
│  └─ Connection Pooling              │
└─────────────────────────────────────┘
```

## Workflow: Test Case Generation Pipeline

```
User Story Input
      │
      ▼
Phase 1: Create Story (storyService)
      │
      ▼
Phase 2: LLM Generation (llmService)
      │ Build Prompt ──► Call OpenAI/Azure ──► Parse Response
      │
      ▼
Phase 3: Rule Validation (ruleEngineService)
      │ ├─ AC Coverage Check
      │ ├─ Scenario Diversity
      │ ├─ Step Completeness
      │ └─ Duplicate Detection
      │
      ▼
Phase 4: Confidence Scoring (scoringService)
      │ ├─ LLM Confidence (50%)
      │ └─ Rule Score (50%)
      │
      ▼
Phase 5: Storage (testcaseService)
      │ └─ PostgreSQL Persistence
      │
      ▼
Phase 6: Reporting (orchestrationService)
      │ └─ Consolidated Response
      │
      ▼
Response to Client
```

## Database Schema

### Tables

- **users** - User accounts with bcrypt passwords
- **user_stories** - User stories with acceptance criteria
- **test_cases** - Generated test cases with LLM output
- **validation_results** - Rule engine validation results
- **export_logs** - Export history and formats
- **refresh_tokens** - JWT refresh token invalidation

See [Database Setup](./docs/DATABASE.md) for full schema definition.

## Security Features

✅ **Authentication & Authorization**
- JWT tokens with expiry
- Refresh token rotation
- Bcrypt password hashing (10 rounds)
- Role-based access control

✅ **Input Validation**
- Joi schema validation on all endpoints
- SQL injection prevention (pg parameterized queries)
- XSS protection via helmet (add to middleware)

✅ **Rate Limiting**
- 100 requests per 15 minutes per IP
- Separate limits possible per endpoint

✅ **Error Handling**
- Consistent error response format
- No internal details in error messages
- Proper HTTP status codes

✅ **Logging**
- Request ID tracking through all services
- Winston JSON logging
- Separate error logs

## Deployment

### Docker

```bash
# Build image
docker build -t testcase-generator-backend .

# Run container
docker run -p 3000:3000 \
  -e DB_HOST=postgres \
  -e OPENAI_API_KEY=sk-... \
  testcase-generator-backend
```

### Docker Compose

```bash
docker-compose up -d
```

See [docker-compose.yml](../docker-compose.yml) for configuration.

## Testing

```bash
# Run all tests
npm test

# Watch mode
npm test:watch

# Coverage report
npm test -- --coverage
```

## Troubleshooting

### Database Connection Failed
- Check PostgreSQL is running
- Verify connection details in .env
- Check firewall/security group rules

### LLM API Errors
- Verify API key in .env
- Check API rate limits
- Ensure correct model name
- Check Azure endpoint format for Azure OpenAI

### Rate Limit Exceeded
- Default: 100 requests per 15 minutes per IP
- Adjust `RATE_LIMIT_MAX_REQUESTS` in .env
- Configure proper proxy headers for X-Forwarded-For

### Authentication Failures
- Get new access token using refresh token
- Check JWT secret in .env matches across environments
- Verify token expiry times

## Logs

Logs stored in `./logs` directory:
- `error.log` - Error level logs
- `combined.log` - All logs

Configure in `.env`:
- `LOG_LEVEL` - info, warn, error
- `LOG_FILE_PATH` - Directory for log files

## Documentation

- [API Documentation](./API_DOCUMENTATION.md)
- [Database Schema](./docs/DATABASE.md)
- [Architecture Design](./docs/ARCHITECTURE.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)

## Contributing

1. Create feature branch (`git checkout -b feature/amazing-feature`)
2. Commit changes (`git commit -m 'Add amazing feature'`)
3. Push to branch (`git push origin feature/amazing-feature`)
4. Open Pull Request

## License

This project is licensed under the MIT License - see [LICENSE](../LICENSE) file for details.

## Support

For issues, questions, or suggestions:
- GitHub Issues: [Issues](https://github.com/your-org/test-case-generation-agent/issues)
- Email: support@example.com

## Changelog

### Version 1.0.0
- Initial release
- LLM integration (OpenAI & Azure OpenAI)
- Test case generation pipeline
- Export to Excel/JSON/CSV
- Authentication & authorization
- Rate limiting
- Comprehensive logging
