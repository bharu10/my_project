# Test Case Generation Agent - Root README

## 🚀 AI-Powered QA Automation Platform

Transform user stories into comprehensive test cases, test scripts, feature files, and no-code automation using LLM intelligence (OpenAI GPT-4, Azure OpenAI, Groq, or local LLMs).

**Version:** 1.1.0  
**Last Updated:** May 3, 2026  
**Status:** ✅ Production Ready

### 🎯 Core Features

✨ **Multi-Modal Test Generation**
- LLM-powered test case creation from user stories
- Automated test script generation (Python, JavaScript, Playwright)
- Feature file generation (Gherkin/BDD format)
- No-code automation generator with visual UI
- Acceptance criteria mapping & validation
- Scenario diversity validation with fuzzy matching

📚 **RAG Pipeline & Knowledge Management**
- Retrieval-Augmented Generation (RAG) with MongoDB
- Hybrid search (vector + BM25 keyword search)
- OpenAI embeddings for semantic similarity
- Existing test case knowledge base integration
- Smart result reranking with cross-encoder
- Deduplication and consolidation

🎯 **Quality Assurance & Evaluation**
- Multi-factor confidence scoring (50% LLM + 50% rules)
- 4 rule-based validation engines
- DeepEval integration for LLM evaluation
- Detailed validation reports
- Step completeness checks

📊 **Enterprise Ready**
- JWT authentication with refresh tokens
- Rate limiting (100 req/15min)
- PostgreSQL with ACID compliance
- MongoDB for knowledge management
- Multi-format export (Excel, JSON, CSV)
- Request ID tracking & audit logs

🔐 **Security**
- Bcrypt password hashing (10 rounds)
- Role-based access control
- Input validation (Joi)
- SQL injection prevention
- CORS protection

## 📋 Project Structure

```
qa-automation/
├── backend/                           # Node.js/Express API
│   ├── src/
│   │   ├── controllers/               # Route handlers
│   │   ├── routes/                    # API endpoints
│   │   ├── services/                  # Business logic
│   │   ├── middleware/                # Express middleware
│   │   ├── validators/                # Input validation
│   │   ├── config/                    # Configuration
│   │   ├── utils/                     # Utilities
│   │   │
│   │   ├── testcase_generator/        # Test Case Generation Module
│   │   │   ├── services/              # Generation orchestration
│   │   │   ├── validators/            # Validation engines
│   │   │   └── utils/                 # Helper functions
│   │   │
│   │   ├── testscript_generator/      # Test Script Generation Module
│   │   │   ├── routes/                # Script generation endpoints
│   │   │   ├── services/              # Python/JS script generation
│   │   │   └── templates/             # Code templates
│   │   │
│   │   ├── feature_generator/         # Feature File Generation Module
│   │   │   ├── routes/                # Feature generation endpoints
│   │   │   ├── services/              # Gherkin/BDD generation
│   │   │   └── validators/            # Feature syntax validation
│   │   │
│   │   ├── no_code_automation_generator/  # No-Code Automation Module
│   │   │   ├── routes/                # Automation endpoints
│   │   │   ├── services/              # Visual automation generation
│   │   │   └── models/                # Automation workflow models
│   │   │
│   │   ├── rag_pipeline/              # RAG Pipeline with MongoDB
│   │   │   ├── config/                # MongoDB configuration
│   │   │   ├── models/                # Mongoose schemas
│   │   │   ├── services/              # RAG orchestration
│   │   │   │   ├── ragService.js
│   │   │   │   ├── ingestionService.js
│   │   │   │   ├── vectorSearchService.js
│   │   │   │   ├── bm25KeywordSearchService.js
│   │   │   │   ├── hybridSearchService.js
│   │   │   │   └── rerankingService.js
│   │   │   └── index.js
│   │   │
│   │   ├── deepeval/                  # DeepEval Integration
│   │   │   ├── config/                # DeepEval configuration
│   │   │   ├── evaluators/            # Custom evaluators
│   │   │   ├── metrics/               # Evaluation metrics
│   │   │   ├── services/              # Evaluation services
│   │   │   ├── routes/                # Evaluation endpoints
│   │   │   └── middleware/            # Evaluation middleware
│   │   │
│   │   └── models/                    # Database models
│   │
│   ├── migrations/                    # Database migrations
│   ├── logs/                          # Application logs
│   ├── exports/                       # Export outputs
│   ├── package.json
│   └── README.md
│
├── frontend/                          # React 18 UI
│   ├── src/
│   │   ├── pages/                     # Page components
│   │   ├── components/                # Reusable components
│   │   ├── store/                     # Zustand stores
│   │   ├── services/                  # API services
│   │   ├── deepeval/                  # DeepEval UI components
│   │   ├── rag_pipeline/              # RAG UI components
│   │   ├── styles/                    # Global styles
│   │   └── index.css
│   ├── package.json
│   └── README.md
│
├── docs/
│   ├── architecture/                  # Architecture documentation
│   │   ├── test_case_generation_agent_enterprise_architecture.md
│   │   ├── test_script_generator_enterprise_architecture.md
│   │   ├── featurefile_scriptgenerator_enterprise_architecture.md
│   │   ├── no_code_automation_enterprise_architecture.md
│   │   ├── rag_pipeline_mongodb_enterprise_architecture.md
│   │   └── deepeval_enterprise_architecture.md
│   ├── config/
│   │   └── env_config_summary.md
│   └── guides/
│       ├── concurrent_setup.md
│       ├── postgres_setup.md
│       └── login_page.md
│
├── scripts/                           # Utility scripts
├── config/                            # Application configuration
├── data/                              # Data files and indexes
├── docker-compose.yml                 # Docker orchestration
├── Dockerfile.backend
├── Dockerfile.frontend
├── package.json
└── README.md (this file)
```

## 🎯 Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# 1. Clone repository
git clone <repo-url>
cd testcase-generator

# 2. Create environment file
cp .env.example .env

# 3. Add LLM API credentials to .env
# - OPENAI_API_KEY or Azure OpenAI credentials
# - JWT secrets (or use defaults for dev)

# 4. Start all services
docker-compose up

# 5. Access application
# - Frontend: http://localhost
# - Backend API: http://localhost:3000
# - Database: localhost:5432

# Stop services
docker-compose down
```

### Option 2: Local Development

#### Backend
```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env
# Edit .env with your configuration

# Start development server (with auto-reload)
npm run dev

# Server runs on http://localhost:3000
```

#### Frontend
```bash
cd frontend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Start development server
npm start

# App opens at http://localhost:3000
```

## 🔑 Configuration

### Required Environment Variables

```bash
# LLM Provider (openai or azure)
LLM_PROVIDER=openai

# OpenAI API Key
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4

# JWT Secrets (generate random 32+ char strings)
JWT_SECRET=your-random-secret-change-in-production
JWT_REFRESH_SECRET=your-random-secret-change-in-production

# Database (if running locally)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=testcase_generator
DB_USER=postgres
DB_PASSWORD=postgres
```

See [.env.example](.env.example) for complete configuration template.

## 📡 API Endpoints

### Authentication
```
POST   /api/auth/signup              Register new user
POST   /api/auth/login               Login user
POST   /api/auth/refresh             Refresh token
GET    /api/auth/me                  Get profile
PUT    /api/auth/profile             Update profile
POST   /api/auth/logout              Logout user
```

### Test Cases
```
POST   /api/testcases/generate       Generate test cases
GET    /api/testcases/story/:id      Get test cases for story
PUT    /api/testcases/story/:id/:tcId Update test case
DELETE /api/testcases/story/:id/:tcId Delete test case
```

### Test Scripts (NEW)
```
POST   /api/testscripts/generate     Generate test scripts
POST   /api/testscripts/validate     Validate script syntax
GET    /api/testscripts/templates    Get available templates
GET    /api/testscripts/languages    Get supported languages
```

### Feature Files (NEW)
```
POST   /api/features/generate        Generate feature files
POST   /api/features/validate        Validate Gherkin syntax
GET    /api/features/scenarios       Get scenario templates
```

### No-Code Automation (NEW)
```
POST   /api/automation/generate      Generate automation workflows
POST   /api/automation/preview       Preview automation flow
POST   /api/automation/export        Export as code/JSON
GET    /api/automation/templates     Get workflow templates
```

### RAG Pipeline (NEW)
```
POST   /api/rag/ingest               Ingest test cases to knowledge base
POST   /api/rag/search               Hybrid search knowledge base
GET    /api/rag/similar              Find similar test cases
POST   /api/rag/manage               Manage knowledge documents
GET    /api/rag/stats                Get RAG pipeline statistics
```

### DeepEval Integration (NEW)
```
POST   /api/deepeval/evaluate        Evaluate test case quality
GET    /api/deepeval/metrics         Get evaluation metrics
POST   /api/deepeval/configure       Configure evaluators
GET    /api/deepeval/reports         Get evaluation reports
```

### Stories
```
GET    /api/stories                  Get user stories
GET    /api/stories/:id              Get single story
DELETE /api/stories/:id              Delete story
```

### Export
```
POST   /api/export/excel             Export to Excel
POST   /api/export/json              Export to JSON
POST   /api/export/csv               Export to CSV
```

### Configuration
```
GET    /api/config/llm               Get LLM configuration
POST   /api/config/update            Update configuration
GET    /api/config/models            Get available models
```

## 🏗️ Architecture

### 6-Phase Orchestration Workflow

```
User Story Input
    ↓
Phase 1: Story Creation (create story in DB)
    ↓
Phase 2: LLM Generation (call OpenAI/Azure with prompt)
    ↓
Phase 3: Rule Validation (4 validation rules)
    ├─ AC Coverage Check
    ├─ Scenario Diversity
    ├─ Step Completeness
    └─ Duplicate Detection
    ↓
Phase 4: Confidence Scoring (multi-factor: 50% LLM + 50% rules)
    ↓
Phase 5: Storage (persist to PostgreSQL)
    ↓
Phase 6: Reporting (generate confidence report)
    ↓
Response with:
├─ Generated test cases
├─ Confidence scores
├─ Validation results
├─ Recommendations
└─ Metadata
```

## 📊 Database Schema

### Tables

| Table | Purpose |
|-------|---------|
| `users` | User accounts with bcrypt passwords |
| `user_stories` | User stories with acceptance criteria |
| `test_cases` | Generated test cases |
| `validation_results` | Rule engine validation results |
| `export_logs` | Export history |
| `refresh_tokens` | Token invalidation tracking |

### Key Features
- ACID compliance
- Connection pooling (2-20 connections)
- Automatic schema creation on startup
- Indexes on frequently queried columns

## 🛡️ Security

### Authentication
- JWT tokens (60-minute expiry)
- Refresh tokens (7-day expiry)
- Bcrypt hashing (10 rounds)
- Token refresh rotation

### Input Validation
- Joi schema validation on all endpoints
- Email format validation
- Password strength requirements (uppercase, lowercase, number, symbol)
- Character length constraints

### Rate Limiting
- 100 requests per 15 minutes per IP
- Separate limits per endpoint possible
- Health check endpoint excluded

### Data Protection
- SQL injection prevention (parameterized queries)
- CORS protection
- Error messages without internal details
- Request ID tracking for audit logs

## 🚄 Performance

### Optimizations
- Database connection pooling
- Request ID tracking through full stack
- Efficient JSON serialization
- Optional Redis caching layer
- Gzip compression in nginx

### Monitoring
- Winston logging with JSON format
- Request timing metrics
- Error tracking with stack traces
- Separate error and combined logs

## 💾 Data Persistence

### PostgreSQL
- Runs in Docker container
- Persistent volume (`postgres_data`)
- Auto-initialization from SQL scripts
- Backup-friendly structure

### Backup
```bash
# Backup database
docker exec testcase-postgres pg_dump -U postgres testcase_generator > backup.sql

# Restore database
docker exec -i testcase-postgres psql -U postgres testcase_generator < backup.sql
```

## 📦 Deployment

### Docker Compose
```bash
docker-compose up --build
```

### Kubernetes
```bash
# Build images
docker build -f Dockerfile.backend -t testcase-backend:latest .
docker build -f Dockerfile.frontend -t testcase-frontend:latest .

# Push to registry
docker push your-registry/testcase-backend:latest
docker push your-registry/testcase-frontend:latest

# Deploy using kubectl
kubectl apply -f k8s/
```

### Cloud Platforms

**AWS EC2:**
1. Launch Ubuntu instance
2. Install Docker
3. Clone repo & configure .env
4. Run `docker-compose up -d`

**Azure Container Instances:**
1. Push to ACR
2. Create container instances
3. Configure environment variables
4. Set up networking

**Heroku:**
1. Create Procfile
2. Set buildpacks
3. Configure .env vars
4. `git push heroku main`

## 📚 Modules & Components

### 1. Test Case Generation
Generate comprehensive test cases from user stories with multi-factor confidence scoring.
- **Location**: `backend/src/testcase_generator/`
- **Key Features**: LLM generation, acceptance criteria mapping, validation rules, confidence scoring
- **Docs**: [Test Case Generation Architecture](./docs/architecture/test_case_generation_agent_enterprise_architecture.md)

### 2. Test Script Generation
Automatically generate executable test scripts in Python, JavaScript, or Playwright format.
- **Location**: `backend/src/testscript_generator/`
- **Key Features**: Multi-language support, syntax validation, template-based generation
- **Docs**: [Test Script Generator Architecture](./docs/architecture/test_script_generator_enterprise_architecture.md)

### 3. Feature File Generator
Generate Gherkin/BDD feature files for Cucumber and Behave frameworks.
- **Location**: `backend/src/feature_generator/`
- **Key Features**: Gherkin syntax generation, scenario templates, validation
- **Docs**: [Feature File Generator Architecture](./docs/architecture/featurefile_scriptgenerator_enterprise_architecture.md)

### 4. No-Code Automation Generator
Create visual automation workflows without code through intuitive UI.
- **Location**: `backend/src/no_code_automation_generator/`
- **Key Features**: Drag-drop workflow builder, visual script generation, multi-format export
- **Docs**: [No-Code Automation Architecture](./docs/architecture/no_code_automation_enterprise_architecture.md)

### 5. RAG Pipeline with MongoDB
Retrieve similar test cases and use them as context for intelligent generation.
- **Location**: `backend/src/rag_pipeline/`
- **Key Features**: Vector search, BM25 keyword search, hybrid search, reranking, deduplication
- **DB**: MongoDB Atlas for knowledge base
- **Docs**: [RAG Pipeline Architecture](./docs/architecture/rag_pipeline_mongodb_enterprise_architecture.md)

### 6. DeepEval Integration
Evaluate test case quality, coherence, and relevance using DeepEval framework.
- **Location**: `backend/src/deepeval/`
- **Key Features**: LLM evaluation, custom metrics, quality scoring, detailed reports
- **Docs**: [DeepEval Architecture](./docs/architecture/deepeval_enterprise_architecture.md)

## 📊 Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.18+
- **LLM Providers**: OpenAI, Azure OpenAI, Groq
- **Databases**: 
  - PostgreSQL 14+ (primary data)
  - MongoDB (RAG knowledge base)
  - Redis (caching, optional)
- **AI/ML**: 
  - DeepEval (evaluation)
  - OpenAI Embeddings (vector search)
  - BM25 (keyword search)
- **Dependencies**: 
  - Bcryptjs, JWT, Joi, Multer, ExcelJS, Playwright
  - Bull (job queues), Natural (NLP)

### Frontend
- **Framework**: React 18.x
- **Routing**: React Router 6.x
- **State**: Zustand
- **Styling**: Tailwind CSS 3.x
- **HTTP**: Axios
- **UI**: Material-UI (MUI)

### DevOps
- **Containerization**: Docker & Docker Compose
- **Orchestration**: Kubernetes ready
- **Cloud**: AWS, Azure, GCP compatible

## 🔧 Environment Variables

```bash
# LLM Configuration
LLM_PROVIDER=openai|azure|groq        # LLM provider
OPENAI_API_KEY=sk-...                 # OpenAI API key
OPENAI_MODEL=gpt-4|gpt-3.5-turbo      # Model name

# Azure OpenAI (if using Azure)
AZURE_OPENAI_API_KEY=...
AZURE_OPENAI_ENDPOINT=https://...
AZURE_OPENAI_DEPLOYMENT=...

# Database - PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=testcase_generator
DB_USER=postgres
DB_PASSWORD=postgres

# Database - MongoDB (RAG Pipeline)
MONGODB_URI=mongodb+srv://user:pass@cluster...
MONGODB_DB_NAME=db_testcases
MONGODB_COLLECTION_NAME=testcases

# Cache - Redis (optional)
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=

# Authentication
JWT_SECRET=your-random-secret-32-chars
JWT_REFRESH_SECRET=your-random-secret-32-chars
JWT_EXPIRY=3600
JWT_REFRESH_EXPIRY=604800

# Server
PORT=3000
NODE_ENV=development|production
LOG_LEVEL=info|debug|warn|error

# Frontend
REACT_APP_API_URL=http://localhost:3000
REACT_APP_ENV=development|production

# Feature Flags
ENABLE_RAG=true|false
ENABLE_DEEPEVAL=true|false
ENABLE_SCRIPT_GENERATION=true|false
ENABLE_FEATURE_GENERATION=true|false
ENABLE_NO_CODE_AUTOMATION=true|false
```

## 📚 Documentation

- [Backend README](./backend/README.md) - API documentation, architecture, development guide
- [Frontend README](./frontend/README.md) - Component guide, state management, styling
- [Architecture Docs](./docs/architecture/) - Detailed architecture for each module
- [Configuration Guide](./docs/config/env_config_summary.md) - Environment setup
- [Setup Guides](./docs/guides/) - Installation and configuration steps
- API Documentation - Swagger/OpenAPI (available at `/api-docs` in production)

## 🧪 Testing

### Backend
```bash
cd backend
npm test              # Run test suite
npm test:watch       # Watch mode
npm test -- --coverage  # With coverage
```

### Frontend
```bash
cd frontend
npm test              # Run test suite
npm test:watch       # Watch mode
```

## 🐛 Troubleshooting

### "Connection refused" on backend startup
- Ensure PostgreSQL container is running: `docker ps`
- Check DB credentials in .env
- Wait 10 seconds for DB to be ready

### LLM API errors
- Verify API key in .env
- Check API rate limits
- Ensure correct model name
- For Azure: verify endpoint format (https://...openai.azure.com/)

### Frontend can't reach backend
- Check backend is running on port 3000
- Verify CORS origin in backend .env
- Check nginx proxy configuration
- Use browser DevTools Network tab for debugging

### Port already in use
```bash
# Find and kill process using port
# macOS/Linux
lsof -i :3000
kill -9 <PID>

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

## 📈 Scaling

### Horizontal Scaling
- Run multiple backend instances behind load balancer
- Use managed PostgreSQL for database
- Use managed Redis for caching
- Configure Nginx upstream servers

### Vertical Scaling
- Increase DB connection pool
- Optimize query performance with indexes
- Enable caching layers
- Monitor performance metrics

## 🤝 Contributing

1. Fork repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Make changes with tests
4. Commit (`git commit -m 'Add amazing feature'`)
5. Push to branch (`git push origin feature/amazing-feature`)
6. Open Pull Request

## 📝 License

MIT License - Free for commercial and personal use

## 📞 Support

- **Issues**: GitHub Issues
- **Discussions**: GitHub Discussions
- **Email**: support@example.com
- **Documentation**: See README files in backend/ and frontend/

## 🎉 Acknowledgments

Built with:
- OpenAI GPT-4 / Azure OpenAI
- React ecosystem
- Express and Node.js
- PostgreSQL community

---

**Version:** 1.1.0  
**Last Updated:** May 3, 2026  
**Status:** ✅ Production Ready  
**Modules:** 6 (Test Generation, Scripts, Features, No-Code, RAG, DeepEval)  
**LLM Providers:** OpenAI, Azure OpenAI, Groq  
**Databases:** PostgreSQL, MongoDB, Redis (optional)
