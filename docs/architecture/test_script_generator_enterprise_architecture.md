# 🏛️ Test Script Generator Enterprise Architecture

**Version**: 2.0  
**Last Updated**: April 15, 2026  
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
7. [Supported Frameworks](#supported-frameworks)
8. [Performance & Scalability](#performance--scalability)

---

## 📊 Executive Summary

### Business Objectives
- **Automated Script Generation**: Convert user stories into executable test automation scripts
- **Multi-Framework Support**: Generate scripts for Cypress, Playwright, Selenium, Pytest
- **Language Diversity**: Support JavaScript, TypeScript, Python, Java, C#, Ruby
- **Quality Assurance**: Ensure generated scripts are ready-to-run with minimal modifications
- **Developer Productivity**: Reduce manual script writing effort by 70%+

### Key Features
- LLM-powered test script generation from user stories
- Multi-framework and multi-language support
- Syntax validation and code formatting
- Best practices integration for each framework
- Configurable generation options (browser, drivers, etc.)
- Export and download capabilities

### Target Outcomes
- 90%+ script generation success rate
- <6 second generation time per story
- Scripts ready to run with 95%+ syntactic validity
- Full audit trail and change tracking

---

## 🏗️ Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER                                │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │         Test Script Generation Interface                     │   │
│  │  • Story Selection                                           │   │
│  │  • Framework & Language Selection                            │   │
│  │  • Script Preview & Editor                                  │   │
│  │  • Copy/Download Options                                     │   │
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
│  │        Script Generator Controller & Routes                   │   │
│  │  Routes:                                                      │   │
│  │  • POST /api/scripts/generate - Generate test scripts        │   │
│  │  • GET /api/scripts/:storyId - Get scripts for story         │   │
│  │  • GET /api/scripts/:storyId/:id - Get single script         │   │
│  │  • PUT /api/scripts/:id - Update script                      │   │
│  │  • DELETE /api/scripts/:id - Delete script                   │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                             │                                         │
│  ┌──────────────────────────▼───────────────────────────────────┐   │
│  │     Script Generation Orchestration Engine                   │   │
│  │  (scriptOrchestrationService.js)                             │   │
│  │                                                              │   │
│  │  Step 1: Parse & Enrich Input                              │   │
│  │    └─ Validate story, extract framework, language settings │   │
│  │                                                              │   │
│  │  Step 2: Build LLM Prompt                                  │   │
│  │    └─ Framework-specific templates                         │   │
│  │    └─ Language-specific syntax guidelines                  │   │
│  │    └─ Best practices for target framework                  │   │
│  │                                                              │   │
│  │  Step 3: Generate Script via LLM                           │   │
│  │    └─ Call OpenAI/Azure OpenAI                             │   │
│  │    └─ Extract code from structured response                │   │
│  │                                                              │   │
│  │  Step 4: Validate & Format                                 │   │
│  │    └─ Syntax validation                                    │   │
│  │    └─ Code formatting & lint checking                      │   │
│  │    └─ Framework configuration injection                    │   │
│  │                                                              │   │
│  │  Step 5: Enhance with Dependencies                         │   │
│  │    └─ Add required imports                                 │   │
│  │    └─ Initialize framework modules                         │   │
│  │                                                              │   │
│  │  Step 6: Generate Dependencies & Config Files              │   │
│  │    └─ package.json updates (if Node.js)                    │   │
│  │    └─ pytest.ini, conftest.py (if Python)                  │   │
│  │    └─ Browser driver configs                               │   │
│  │                                                              │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                             │                                         │
│  ┌──────────────────────────▼───────────────────────────────────┐   │
│  │      Service Layer Components                               │   │
│  │                                                              │   │
│  │  • scriptService.js                                         │   │
│  │    - CRUD operations for scripts                            │   │
│  │    - Database persistence                                  │   │
│  │                                                              │   │
│  │  • scriptOrchestrationService.js                            │   │
│  │    - Multi-stage generation pipeline                        │   │
│  │    - Framework-specific logic                               │   │
│  │    - Syntax validation                                      │   │
│  │                                                              │   │
│  │  • llmService.js                                            │   │
│  │    - OpenAI/Azure OpenAI integration                        │   │
│  │    - Framework-aware prompting                              │   │
│  │    - Streaming & retry logic                                │   │
│  │                                                              │   │
│  │  • exportService.js                                         │   │
│  │    - Code export (raw, zip with dependencies)              │   │
│  │    - Format conversion                                      │   │
│  │                                                              │   │
│  │  • ruleEngineService.js                                     │   │
│  │    - Syntax validation rules                                │   │
│  │    - Framework best practices enforcement                   │   │
│  │    - Code quality checks                                    │   │
│  │                                                              │   │
│  └───────────────────────────────────────────────────────────────┘   │
│                                                                       │
│  ┌───────────────────────────────────────────────────────────────┐   │
│  │     Data Persistence & Analytics                             │   │
│  │                                                              │   │
│  │  • PostgreSQL (Primary Database)                            │   │
│  │    - test_scripts table                                     │   │
│  │    - script_templates table                                 │   │
│  │    - generation_logs table                                  │   │
│  │                                                              │   │
│  │  • Redis (Optional Caching)                                 │   │
│  │    - Generation cache (TTL: 24h)                            │   │
│  │    - Session management                                     │   │
│  │                                                              │   │
│  │  • File Storage                                             │   │
│  │    - Generated scripts                                      │   │
│  │    - Config files                                           │   │
│  │    - Dependency manifests                                   │   │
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

#### **Test Script Generator**
- `pages/TestScriptGeneratorPage.jsx` - Main script generation page
- `components/TestScriptGenerator/ScriptForm.jsx` - form with framework selection
- `components/TestScriptGenerator/FrameworkSelector.jsx` - Framework & language picker
- `components/TestScriptGenerator/ScriptPreview.jsx` - Script code preview
- `components/TestScriptGenerator/ScriptDownload.jsx` - Download/copy functionality

#### **State Management**
- `store/testscriptGeneratorStore.js` - Zustand store for generation state
- `store/authStore.js` - User authentication

### 2. Backend Components (`backend/src/`)

#### **Controllers** (`testscript_generator/controllers/`)
- `scriptController.js` - HTTP request handlers
  - `generateScripts()` - Main generation endpoint
  - `getScripts()` - Retrieve generated scripts
  - `getScript()` - Get single script
  - `updateScript()` - Edit script
  - `deleteScript()` - Remove script

#### **Services** (`testscript_generator/services/`)
- `scriptService.js` - Data access layer
  - CRUD operations
  - Database queries
  - Pagination logic

- `scriptOrchestrationService.js` - 6-stage generation pipeline
  - Input parsing
  - Framework-aware prompt building
  - LLM integration
  - Validation
  - Enhancement
  - Dependency management

#### **Core Services** (`services/`)
- `llmService.js` - LLM integration (OpenAI/Azure)
- `exportService.js` - Code export functionality
- `ruleEngineService.js` - Syntax & quality validation
- `storyService.js` - User story retrieval

#### **Routes** (`testscript_generator/routes/`)
- `scriptRoutes.js` - Express routes

#### **Middleware** (`middleware/`)
- `authMiddleware.js` - JWT validation
- `rateLimiter.js` - Rate limiting
- `validationMiddleware.js` - Input validation
- `errorHandler.js` - Error handling

---

## 📊 Data Flow Architecture

### Script Generation Flow
```
1. User selects story & chooses framework/language
   ↓
2. Frontend sends POST /api/scripts/generate
   ↓
3. Backend validates JWT + rate limit
   ↓
4. Script Orchestration Pipeline:
   
   Stage 1: Parse & Enrich
   - Load story details
   - Validate framework selection
   - Set language-specific options
   
   Stage 2: Build Framework Prompt
   - Load framework template (Cypress/Playwright/Selenium/Pytest)
   - Inject language-specific syntax guidelines
   - Add best practices for framework
   - Include POM (Page Object Model) patterns if applicable
   
   Stage 3: Call LLM
   - Send prompt to OpenAI/Azure OpenAI
   - With retry logic (exponential backoff)
   - Extract code block from structured response
   
   Stage 4: Validate & Format
   - Parse syntax based on language
   - Apply linting rules
   - Format code (prettier/black)
   - Validate against framework patterns
   
   Stage 5: Enhance
   - Add missing imports
   - Inject framework initialization
   - Add configuration boilerplate
   - Include error handling patterns
   
   Stage 6: Generate Manifests
   - Create package.json (if Node.js)
   - Create requirements.txt (if Python)
   - Add framework config files
   - WebDriver manager setup
   
5. Save to PostgreSQL
6. Return script + metadata
7. Frontend displays preview + download option
```

### Framework-Specific Customization
```
Cypress (JavaScript/TypeScript)
├─ Template: import Cypress, describe/it blocks
├─ Imports: cy object methods
├─ Best Practices: Page Object Model, fixtures
└─ Config: cypress.json generation

Playwright (JS/TS/Python/Java/C#)
├─ Template: browser.launch(), page.goto()
├─ Imports: @playwright/test
├─ Best Practices: page objects, test hooks
└─ Config: playwright.config.ts

Selenium (Java/Python/C#/Ruby)
├─ Template: WebDriver, element locators
├─ Imports: selenium-webdriver, unittest
├─ Best Practices: PageFactory, waits
└─ Config: driver initialization, capabilities

Pytest (Python)
├─ Template: def test_*, fixtures
├─ Imports: pytest, conftest patterns
├─ Best Practices: assertions, parametrization
└─ Config: conftest.py, requirements.txt
```

---

## 🔌 API Endpoints

### Generate Test Scripts
```
POST /api/scripts/generate
Headers: Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

Body:
{
  "title": "User login functionality",
  "description": "As a user, I want to log in with email and password",
  "acceptanceCriteria": [
    "Email validation should be enforced",
    "Invalid credentials show error"
  ],
  "options": {
    "framework": "Cypress",
    "language": "TypeScript",
    "browser": "chromium",
    "headless": true,
    "includeDataDriven": true,
    "includeParallel": true
  }
}

Response:
{
  "success": true,
  "data": {
    "storyId": "story_uuid_123",
    "scripts": [
      {
        "id": "script_001",
        "framework": "Cypress",
        "language": "TypeScript",
        "code": "describe('Login', () => { ... })",
        "dependencies": ["cypress@latest", "cypress-xpath"],
        "configFiles": {
          "cypress.json": {...}
        },
        "isExecutable": true,
        "syntax_check": "passed"
      }
    ],
    "metadata": {
      "generationTime": 5200,
      "framework": "Cypress",
      "language": "TypeScript"
    }
  },
  "meta": {
    "requestId": "req_uuid_789",
    "generatedAt": "2026-04-15T11:00:00Z"
  }
}
```

### Retrieve Scripts
```
GET /api/scripts/:storyId?limit=20&offset=0
Headers: Authorization: Bearer <JWT_TOKEN>

Response:
{
  "success": true,
  "data": [...scripts array...],
  "pagination": {
    "total": 5,
    "limit": 20,
    "offset": 0
  }
}
```

### Export Script with Dependencies
```
POST /api/scripts/export
Headers: Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

Body:
{
  "scriptId": "script_001",
  "format": "zip" | "raw" | "docker",
  "includeConfig": true,
  "includeDependencies": true
}

Response:
{
  "success": true,
  "downloadUrl": "https://api.example.com/downloads/script_export_123.zip",
  "contents": {
    "script": "tests/login.spec.ts",
    "config": "cypress.json",
    "dependencies": "package.json",
    "readme": "README.md"
  }
}
```

---

## 🎯 Supported Frameworks

| Framework | Languages | Best For | Import |
|-----------|-----------|----------|--------|
| **Cypress** | JS, TS | Modern web apps | `npm install cypress` |
| **Playwright** | JS, TS, Python, Java, C# | Cross-browser testing | `npm install @playwright/test` |
| **Selenium** | Java, Python, C#, Ruby | Enterprise browsers | `pip install selenium` |
| **Pytest** | Python | API & unit testing | `pip install pytest` |

---

## 🔐 Security Architecture

- **Authentication**: JWT tokens with 60-minute expiry
- **Authorization**: Role-based access control
- **Input Validation**: Joi schemas on all endpoints
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Code Injection Prevention**: Sanitized LLM outputs
- **Logging**: Request ID tracking for all operations

---

## 📈 Performance & Scalability

| Metric | Target | Implementation |
|--------|--------|-----------------|
| Single Generation | <6s | ~5.2s average |
| Batch (50 stories) | <5 min | Async queue support |
| API Response | <200ms | <150ms median |
| Concurrent Users | 1000+ | Horizontal scaling ready |
| Code Quality | 95% valid | Syntax validation enabled |

---

## 🔄 Integration Patterns

### With Test Case Generator
- Use generated test cases as script input
- Maintain story-to-case-to-script traceability
- Share acceptance criteria mapping

### With RAG Pipeline
- Context-aware framework recommendations
- Similar test pattern retrieval
- Knowledge base of tested frameworks

### CI/CD Integration
- Export scripts ready for Jenkins/GitLab CI
- Docker container generation optional
- Pre-configured pytest/jest runners

---

## 📝 Deployment Guide

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- OpenAI/Azure OpenAI API key
- Browser drivers (optional for validation)

### Environment Variables
```env
# LLM Configuration
OPENAI_API_KEY=sk-...
AZURE_OPENAI_KEY=...

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/testcase_gen

# Auth
JWT_SECRET=your_jwt_secret_key

# Server
PORT=3000
NODE_ENV=production
```

### Deployment Steps
1. `npm install`
2. Set environment variables
3. `npm run migrate`
4. `npm start`
5. Verify: `GET /health`
