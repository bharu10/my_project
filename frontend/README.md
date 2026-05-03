# Test Case Generation Agent - Frontend

A modern React application for generating intelligent test cases, test scripts, feature files, and no-code automation workflows using LLM technology.

**Version:** 1.1.0  
**Last Updated:** May 3, 2026  
**Status:** Production Ready

## Features

✅ **Multi-Modal Test Generation UI**
- Test case generation with intuitive forms
- Test script generation with language selection
- Feature file (Gherkin/BDD) generation
- No-code automation workflow builder with visual UI
- Real-time syntax validation
- Code preview with syntax highlighting

✅ **RAG Pipeline UI** (NEW)
- Knowledge base search interface
- Similar test case discovery
- Ingestion management
- Search statistics dashboard

✅ **Quality Evaluation UI** (NEW)
- DeepEval metrics visualization
- Test quality scoring dashboard
- Evaluation reports and analytics
- Custom evaluator configuration

✅ **User Authentication**
- Signup with email and secure password
- Login with JWT tokens
- Automatic token refresh
- Profile management

✅ **Results & Analysis**
- Visual display of generated artifacts
- Confidence score visualization
- Evaluation metrics dashboard
- Multi-format export (Excel, JSON, CSV)
- Test case/script/feature management (edit, delete)

✅ **User Experience**
- Responsive design (mobile-friendly)
- Dark/Light mode ready
- Loading states and error handling
- Toast notifications
- Code syntax highlighting

✅ **Performance**
- Client-side state management with Zustand
- Optimized React rendering
- Lazy loading of routes
- Efficient API calls
- Memoized components

## Tech Stack

- **React** 18.x - UI library
- **React Router** 6.x - Client-side routing
- **Zustand** - State management
- **Tailwind CSS** 3.x - Styling
- **Material-UI (MUI)** 5.x - Component library
- **Axios** - HTTP client
- **JWT Decode** - Token parsing
- **Prism.js** - Code syntax highlighting (optional)
- **Excel.js** / **XLSX** - Export functionality

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
cd frontend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Update API URL if needed (default: http://localhost:3000)
```

### Development

```bash
npm start
```

Frontend will open at `http://localhost:3000`

### Production Build

```bash
npm run build
```

Creates optimized build in `build/` directory.

## Project Structure

```
frontend/src/
├── pages/                         # Page components
│   ├── HomePage.jsx              # Landing page
│   ├── LoginPage.jsx             # Login form
│   ├── SignupPage.jsx            # Signup form
│   ├── ProfilePage.jsx           # User profile
│   ├── DashboardPage.jsx         # Main dashboard
│   └── GeneratorPage.jsx         # Generator hub
│
├── components/                    # Reusable components
│   ├── Navbar.jsx                # Navigation bar
│   ├── ProtectedRoute.jsx        # Auth wrapper
│   ├── TestCaseTable.jsx         # Results table
│   ├── ExportButton.jsx          # Multi-format export
│   ├── LoadingSpinner.jsx        # Loading indicator
│   └── NotificationToast.jsx     # Toast notifications
│
├── deepeval/                      # DeepEval UI Module (NEW)
│   ├── pages/
│   │   ├── EvaluationPage.jsx    # Evaluation dashboard
│   │   ├── MetricsPage.jsx       # Metrics visualization
│   │   └── ReportsPage.jsx       # Reports and analytics
│   ├── components/
│   │   ├── QualityScoreCard.jsx  # Quality metrics card
│   │   ├── EvaluatorConfig.jsx   # Evaluator settings
│   │   └── MetricsChart.jsx      # Metrics visualization
│   └── store/
│       └── deepevalStore.js      # DeepEval state management
│
├── rag_pipeline/                  # RAG Pipeline UI Module (NEW)
│   ├── pages/
│   │   ├── KnowledgeBase.jsx     # KB search interface
│   │   ├── SimilarTestCases.jsx  # Similar cases display
│   │   └── IngestManager.jsx     # Ingestion management
│   ├── components/
│   │   ├── SearchBar.jsx         # RAG search interface
│   │   ├── DocumentCard.jsx      # Document display
│   │   └── StatsWidget.jsx       # RAG statistics
│   └── store/
│       └── ragStore.js           # RAG state management
│
├── generators/                    # Generator UI Components (NEW)
│   ├── TestCaseGenerator.jsx     # Test case generation form
│   ├── TestScriptGenerator.jsx   # Test script generation
│   ├── FeatureGenerator.jsx      # Feature file generation
│   └── NoCodeAutomation.jsx      # Visual workflow builder
│
├── services/                      # API services
│   ├── authService.js            # Authentication API
│   ├── testcaseService.js        # Test case API
│   ├── testscriptService.js      # Test script API (NEW)
│   ├── featureService.js         # Feature API (NEW)
│   ├── automationService.js      # Automation API (NEW)
│   ├── ragService.js             # RAG API (NEW)
│   ├── deepevalService.js        # DeepEval API (NEW)
│   └── exportService.js          # Export API
│
├── store/                         # Zustand stores
│   ├── authStore.js              # Auth state
│   ├── testcaseStore.js          # Test case state
│   ├── testscriptStore.js        # Test script state (NEW)
│   ├── featureStore.js           # Feature state (NEW)
│   ├── automationStore.js        # Automation state (NEW)
│   ├── ragStore.js               # RAG state (NEW)
│   └── deepevalStore.js          # DeepEval state (NEW)
│
├── styles/                        # Styling
│   ├── tailwind.css              # Tailwind config
│   ├── theme.css                 # Custom theme
│   └── animations.css            # Custom animations
│
├── App.jsx                        # Root component
├── index.jsx                      # Entry point
└── index.css                      # Global styles
```

## Routes

| Route | Component | Description | Auth |
|-------|-----------|-------------|------|
| `/` | HomePage | Landing page | None |
| `/login` | LoginPage | User login | None |
| `/signup` | SignupPage | User registration | None |
| `/dashboard` | DashboardPage | Main dashboard | ✅ |
| `/profile` | ProfilePage | User profile & settings | ✅ |
| `/generate` | GeneratorPage | Generator hub | ✅ |
| `/generate/testcase` | TestCaseGenerator | Generate test cases | ✅ |
| `/generate/script` | TestScriptGenerator | Generate test scripts | ✅ |
| `/generate/feature` | FeatureGenerator | Generate feature files | ✅ |
| `/generate/automation` | NoCodeAutomation | Visual automation builder | ✅ |
| `/results/:id` | ResultsPage | View results | ✅ |
| `/rag/search` | KnowledgeBase | RAG search interface | ✅ |
| `/rag/similar/:id` | SimilarTestCases | Similar cases | ✅ |
| `/rag/manage` | IngestManager | Ingestion management | ✅ |
| `/deepeval/metrics` | MetricsPage | Evaluation metrics | ✅ |
| `/deepeval/reports` | ReportsPage | Reports & analytics | ✅ |

## API Integration

All API calls go to the backend API endpoint (configured via `.env` and axios instance).

### Authentication

Authorization header format:
```
Authorization: Bearer {accessToken}
```

Tokens are stored in localStorage and automatically included in requests via axios interceptors.

### Service Modules

1. **authService.js** - User signup, login, logout, token refresh
2. **testcaseService.js** - Test case generation, retrieval, updates
3. **testscriptService.js** - Test script generation, syntax validation
4. **featureService.js** - Feature file generation, Gherkin validation
5. **automationService.js** - Automation workflow generation and export
6. **ragService.js** - Knowledge base search, ingestion, similar cases
7. **deepevalService.js** - Quality evaluation, metrics retrieval
8. **exportService.js** - Multi-format export (Excel, JSON, CSV)

## UI Modules

### Test Case Generator
Generate comprehensive test cases from user stories.
- **Location**: `src/generators/TestCaseGenerator.jsx`
- **Features**: Story input, criteria management, result display, confidence scores

### Test Script Generator
Generate executable test scripts in multiple languages.
- **Location**: `src/generators/TestScriptGenerator.jsx`
- **Features**: Language selection, template choice, code preview, syntax highlighting

### Feature Generator
Generate Gherkin/BDD feature files for behavior-driven testing.
- **Location**: `src/generators/FeatureGenerator.jsx`
- **Features**: Scenario templates, syntax validation, readability preview

### No-Code Automation
Visual workflow builder for test automation without code.
- **Location**: `src/generators/NoCodeAutomation.jsx`
- **Features**: Drag-drop workflow builder, visual scripts, multi-format export

### RAG Pipeline UI
Search and manage the knowledge base of similar test cases.
- **Location**: `src/rag_pipeline/`
- **Features**: Hybrid search, document display, statistics, ingestion management

### DeepEval Integration
Visualize test quality metrics and evaluation results.
- **Location**: `src/deepeval/`
- **Features**: Quality scores, metrics charts, evaluation reports

## State Management

### authStore
```javascript
{
  user,                    // Current user object
  accessToken,             // JWT access token
  refreshToken,            // JWT refresh token
  isLoading,               // Loading state
  error,                   // Error message
  
  // Methods
  login(email, password),
  signup(email, password, organization),
  logout(),
  initializeAuth(),
  isAuthenticated()
}
```

### testcaseStore
```javascript
{
  stories,                 // List of user stories
  testCases,               // Generated test cases
  currentStory,            // Current story
  isLoading,               // Loading state
  error,                   // Error message
  
  // Methods
  fetchStories(token),
  generateTestCases(input, token),
  fetchTestCases(storyId, token),
  updateTestCase(updates, token),
  deleteTestCase(id, token)
}
```

### testscriptStore (NEW)
```javascript
{
  scripts,                 // Generated test scripts
  currentScript,           // Current script
  selectedLanguage,        // Python | JavaScript | Playwright
  isLoading,               // Loading state
  error,                   // Error message
  
  // Methods
  generateScript(input, language, token),
  validateSyntax(code, token),
  exportScript(format, token)
}
```

### featureStore (NEW)
```javascript
{
  features,                // Generated feature files
  currentFeature,          // Current feature
  isLoading,               // Loading state
  error,                   // Error message
  
  // Methods
  generateFeature(input, token),
  validateGherkin(content, token),
  getScenarioTemplates()
}
```

### automationStore (NEW)
```javascript
{
  workflows,               // Automation workflows
  currentWorkflow,         // Current workflow
  isLoading,               // Loading state
  error,                   // Error message
  
  // Methods
  generateWorkflow(input, token),
  previewWorkflow(id, token),
  exportWorkflow(id, format, token)
}
```

### ragStore (NEW)
```javascript
{
  searchResults,           // Search results from knowledge base
  similarCases,            // Similar test cases
  stats,                   // RAG pipeline statistics
  isLoading,               // Loading state
  error,                   // Error message
  
  // Methods
  search(query, token),
  findSimilar(caseId, token),
  ingestDocuments(docs, token),
  getStats(token)
}
```

### deepevalStore (NEW)
```javascript
{
  metrics,                 // Evaluation metrics
  scores,                  // Quality scores
  reports,                 // Evaluation reports
  isLoading,               // Loading state
  error,                   // Error message
  
  // Methods
  evaluateTestCase(caseId, token),
  getMetrics(token),
  configureEvaluators(config, token),
  getReports(token)
}
```

## Styling

### Tailwind CSS

Use Tailwind utility classes for styling. Custom classes defined in `index.css`:

- `.btn-primary`, `.btn-secondary`, `.btn-danger` - Buttons
- `.card` - Card container
- `.form-input`, `.form-label` - Form elements
- `.badge`, `.badge-success`, `.badge-warning` - Badges
- `.spinner` - Loading spinner

### Color Scheme

- Primary: Indigo (#4f46e5)
- Secondary: Cyan (#06b6d4)
- Success: Green (#10b981)
- Warning: Amber (#f59e0b)
- Danger: Red (#ef4444)

## Testing

```bash
npm test
```

Tests are run with Jest and React Testing Library.

## Deployment

### Docker

```bash
docker build -t testcase-generator-frontend .
docker run -p 3000:3000 testcase-generator-frontend
```

### Netlify / Vercel

1. Push to GitHub
2. Connect repository to Netlify/Vercel
3. Set build command: `npm run build`
4. Set publish directory: `build`

## Environment Variables

| Variable | Example | Description |
|----------|---------|-------------|
| `REACT_APP_API_BASE_URL` | `http://localhost:3000` | Backend API URL |
| `REACT_APP_ENV` | `development` | Environment name |

## Troubleshooting

### CORS Errors

- Backend must have CORS enabled
- Check `.env` for correct `REACT_APP_API_BASE_URL`

### Token Expired

- Automatically refreshes using refresh token
- Redirects to login if both tokens invalid

### API Connection Failed

- Check backend is running on `http://localhost:3000`
- Check network tab in DevTools for details

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers

## Performance Optimization

- Code splitting with React.lazy() for routes
- Memoization of components with React.memo()
- Zustand for efficient state updates
- CSS-in-JS only where necessary (Tailwind static)

## Contributing

1. Create feature branch
2. Make changes
3. Commit with clear messages
4. Push and create PR

## License

MIT License

## Support

For issues and questions:
- GitHub Issues: [Link]
- Email: support@example.com

---

**Version:** 1.1.0  
**Last Updated:** May 3, 2026  
**Status:** Production Ready  
**Features:** 6 major UI modules + DeepEval + RAG visualization  
**State Stores:** 7 (Auth, TestCase, TestScript, Feature, Automation, RAG, DeepEval)
