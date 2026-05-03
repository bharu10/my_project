# Frontend RAG Pipeline

## Overview

The RAG (Retrieval-Augmented Generation) pipeline is organized separately from the main application to provide clear separation of concerns and maintainability. This mirrors the backend architecture structure.

## Directory Structure

```
frontend/src/rag_pipeline/
├── config/
│   └── groqConfig.js          # Groq LLM configuration (loads from env vars)
├── services/
│   ├── groqLLMService.js      # Groq API communication service
│   └── ragSearchService.js    # MongoDB knowledge base search service
├── hooks/
│   └── useRAG.js              # React hook for RAG operations
└── index.js                   # Module exports
```

## Configuration: `config/groqConfig.js`

**Purpose**: Manages Groq LLM configuration loaded from environment variables

**Key Features**:
- Loads `REACT_APP_GROQ_API_KEY` and `REACT_APP_GROQ_MODEL` from environment
- NO hardcoded credentials in source code
- Validation methods to check configuration readiness
- Safe config getter that masks API key in logs

**Usage**:
```javascript
import groqConfig from '../rag_pipeline/config/groqConfig';

// Check if configured
if (groqConfig.isConfigured()) {
  console.log('Groq is ready');
}

// Get safe config (for logging)
const safe = groqConfig.getSafeConfig();
// Output: { apiKey: '***qpupQWy', model: 'llama-3.3-70b-versatile', ... }
```

## Services

### `services/groqLLMService.js`

**Purpose**: Handles all Groq LLM API communication via backend proxy

**Key Methods**:
- `generateCompletion(prompt, options)` - Generate text completion
- `generateTestCasesWithRAG(userStory, ragContext, options)` - Generate test cases with RAG context
- `getModelInfo()` - Get model information

**Usage**:
```javascript
import groqLLMService from '../rag_pipeline/services/groqLLMService';

const testCases = await groqLLMService.generateTestCasesWithRAG(
  userStory,
  ragContext,
  { temperature: 0.7 }
);
```

### `services/ragSearchService.js`

**Purpose**: Handles searches against MongoDB knowledge base

**Key Methods**:
- `searchTestcases(query, options)` - Search for relevant test cases
- `getRegressionTestcases(userStory, options)` - Get regression test cases
- `getSearchMethodOptions()` - Get available search methods

**Search Methods**:
- `vector` - Semantic search using embeddings
- `keyword` - Exact keyword matching
- `hybrid` - Combination of both (recommended)

**Usage**:
```javascript
import ragSearchService from '../rag_pipeline/services/ragSearchService';

// Get regression test cases
const testcases = await ragSearchService.getRegressionTestcases(
  userStory,
  { count: 5, searchMethod: 'hybrid' }
);
```

## React Hook: `hooks/useRAG.js`

**Purpose**: React hook that encapsulates RAG pipeline operations for easy component integration

**Hook Return Values**:
```javascript
const rag = useRAG();

// State
rag.isLoading           // Loading state
rag.error               // Error messages
rag.searchResults       // Search results

// Configuration methods
rag.isConfigured()      // Check if RAG is ready
rag.getConfigStatus()   // Get detailed config status
rag.getModelInfo()      // Get model information
rag.getSearchOptions()  // Get search method options

// Operations
rag.search()                    // Search test cases
rag.getRegressionTestcases()   // Get regression test cases
rag.generateWithRAG()          // Generate with RAG context
rag.clearError()               // Clear error state
```

**Usage in Components**:
```javascript
import { useRAG } from '../rag_pipeline/hooks/useRAG';

export const MyComponent = () => {
  const rag = useRAG();

  useEffect(() => {
    // Check configuration on mount
    if (!rag.isConfigured()) {
      console.error('RAG not configured:', rag.getConfigStatus().errors);
    }
  }, [rag]);

  const handleGenerate = async () => {
    try {
      const result = await rag.generateWithRAG(userStory, {
        searchMethod: 'hybrid',
        regressionCount: 5
      });
      console.log('Generated:', result.testCases);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      {!rag.isConfigured() && <p>RAG not configured</p>}
      <button onClick={handleGenerate} disabled={rag.isLoading}>
        Generate
      </button>
    </div>
  );
};
```

## Environment Variables

**Required** (must be set in `.env`):
```env
REACT_APP_GROQ_API_KEY=gsk_...your_key_here...
REACT_APP_GROQ_MODEL=llama-3.3-70b-versatile
```

**Optional**:
```env
REACT_APP_API_URL=http://localhost:8000/api
REACT_APP_GROQ_BASE_URL=https://api.groq.com/openai/v1
REACT_APP_GROQ_TIMEOUT=30000
```

**Important**: Never commit `.env` file with actual credentials to version control. Use `.env.example` as template.

## Best Practices

### 1. **Never Hardcode Credentials**
❌ Bad:
```javascript
const apiKey = 'gsk_QZNnHHUiRMzviKELkhYzWGdyb3FY...';
```

✅ Good:
```javascript
import groqConfig from '../rag_pipeline/config/groqConfig';
const apiKey = groqConfig.apiKey; // From environment
```

### 2. **Use useRAG Hook in Components**
Instead of creating your own state management for RAG, use the hook:

```javascript
// ✅ Recommended
const rag = useRAG();
const results = await rag.search(query);

// ❌ Avoid - duplicating functionality
const [isLoading, setIsLoading] = useState(false);
// ... manual API calls ...
```

### 3. **Check Configuration Early**
```javascript
useEffect(() => {
  if (!rag.isConfigured()) {
    // Show configuration warning
    // Disable RAG features
  }
}, [rag]);
```

### 4. **Handle Errors Gracefully**
```javascript
try {
  const results = await rag.search(query);
} catch (err) {
  console.error('Search failed:', err);
  // Show user-friendly error message
}
```

### 5. **Use Search Method Options**
```javascript
const searchOptions = rag.getSearchOptions();
// Returns {
//   vector: { label: '🎯 Vector Search...', description: '...' },
//   keyword: { ... },
//   hybrid: { ... }
// }
```

## Adding New RAG Features

To add a new RAG feature:

1. **Create service** in `services/` if it involves external API calls
2. **Create hook** in `hooks/` if it's a React component feature
3. **Export from** `index.js`
4. **Use in components** via the hook

Example:
```javascript
// services/ragAnalyticsService.js
class RAGAnalyticsService {
  async getTestCaseMetrics() { ... }
}

// Export from index.js
export { default as ragAnalyticsService } from './services/ragAnalyticsService';

// Use in component via hook or direct import
```

## Testing RAG Pipeline

```javascript
import { useRAG } from '../rag_pipeline/hooks/useRAG';

export const RAGTest = () => {
  const rag = useRAG();

  return (
    <div>
      <p>Configured: {rag.isConfigured() ? 'Yes' : 'No'}</p>
      <p>Model: {rag.getModelInfo().name}</p>
      <button onClick={() => rag.search('test')}>Test Search</button>
    </div>
  );
};
```

## Integration with Backend

The frontend RAG pipeline communicates with the backend via:

- `/api/rag/search` - Search endpoint
- `/api/rag/regression-testcases` - Regression testcase endpoint
- `/api/rag/llm-completion` - LLM completion endpoint
- `/api/rag/feedback` - User feedback endpoint

All requests include:
- Authorization token from localStorage
- Groq model configuration
- Search parameters

## Troubleshooting

### "RAG is not configured"
**Cause**: Environment variables not set
**Solution**: 
```bash
# In .env file
REACT_APP_GROQ_API_KEY=your_actual_key_here
REACT_APP_GROQ_MODEL=llama-3.3-70b-versatile
```

### API calls failing
**Check**:
1. Backend is running on `http://localhost:8000`
2. `REACT_APP_API_URL` is set correctly
3. Authentication token is valid

## Performance Considerations

- Vector search (semantic) is slower but more accurate
- Keyword search (exact) is faster but less flexible
- Hybrid search balances both approaches (recommended)
- Cache search results when possible

## Security

- ✅ API keys loaded from environment, never in source
- ✅ Sensitive data (API keys) masked in logs
- ✅ All requests go through backend proxy
- ✅ Frontend never directly calls external LLM APIs
