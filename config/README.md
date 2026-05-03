# Configuration Files

This directory contains all configuration files for the QA Automation Platform.

## Files

### 1. `default.config.json`
Default application configuration including:
- App settings (name, version, environment)
- Authentication (JWT, passwords, sessions)
- Rate limiting
- CORS settings
- Feature flags
- Logging configuration
- Performance settings
- API configuration
- Monitoring settings

### 2. `deepeval.config.json`
DeepEval evaluation framework configuration:
- Metric thresholds (optimized for keyword-based algorithm)
- Metric weights
- Composite score thresholds
- Model information
- Future improvement recommendations
- Best practices

### 3. `llm.config.json`
LLM provider configuration:
- Supported providers (OpenAI, Azure OpenAI, Groq)
- Model settings and parameters
- Generation settings for each module
- Prompt templates
- Fallback strategy
- Rate limits and timeouts

### 4. `database.config.json`
Database configuration:
- PostgreSQL settings (primary database)
- MongoDB settings (RAG knowledge base)
- Redis settings (optional caching)
- Connection pool settings
- Backup configuration

## Usage

### Environment Variables
All configurations support environment variable substitution using `${VARIABLE:default_value}` syntax.

**Example**:
```json
{
  "host": "${DB_HOST:localhost}",
  "port": "${DB_PORT:5432}"
}
```

If `DB_HOST` environment variable is set, it will be used. Otherwise, defaults to `localhost`.

### Loading Configuration

```javascript
const defaultConfig = require('./config/default.config.json');
const deepevalConfig = require('./config/deepeval.config.json');
const llmConfig = require('./config/llm.config.json');
const dbConfig = require('./config/database.config.json');
```

### Overriding Configuration

1. **Environment Variables**: Set env vars to override any config value
2. **Runtime**: Pass config object during service initialization
3. **Config Files**: Modify JSON files directly (for non-sensitive data)

## Security Notes

⚠️ **Important**: Never commit sensitive data like:
- API keys
- Database passwords
- JWT secrets

Use environment variables for these values:
```bash
# .env file (not committed)
OPENAI_API_KEY=sk-...
DB_PASSWORD=secure_password
JWT_SECRET=long_random_string
```

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.1.0 | 2026-05-03 | Optimized DeepEval thresholds, added all config files |
| 1.0.0 | 2026-04-15 | Initial configuration structure |

## Recommendations for Production

1. ✅ Use environment variables for all secrets
2. ✅ Adjust rate limits based on expected load
3. ✅ Configure proper CORS origins
4. ✅ Enable SSL/TLS for database connections
5. ✅ Set up proper logging and monitoring
6. ✅ Configure backup schedules
7. ✅ Review and adjust LLM rate limits
8. ✅ Monitor DeepEval metric performance

## Support

For configuration-related issues, please refer to:
- [Backend README](../backend/README.md)
- [Architecture Documentation](../docs/architecture/)
- [Environment Setup Guide](../docs/config/env_config_summary.md)
