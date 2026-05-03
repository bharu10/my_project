/**
 * Groq LLM Configuration
 * Loads Groq API credentials from environment variables
 * Never hardcode credentials in source code
 */

class GroqConfig {
  constructor() {
    this.apiKey = process.env.REACT_APP_GROQ_API_KEY;
    this.model = process.env.REACT_APP_GROQ_MODEL || 'llama-3.3-70b-versatile';
    this.baseURL = process.env.REACT_APP_GROQ_BASE_URL || 'https://api.groq.com/openai/v1';
    this.timeout = parseInt(process.env.REACT_APP_GROQ_TIMEOUT || '30000', 10);
  }

  /**
   * Validate configuration
   * @returns {Object} Validation result {valid: boolean, errors: string[]}
   */
  validate() {
    const errors = [];

    if (!this.apiKey) {
      errors.push('REACT_APP_GROQ_API_KEY is not configured');
    }

    if (!this.model) {
      errors.push('REACT_APP_GROQ_MODEL is not configured');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Check if configuration is ready
   * @returns {boolean} True if valid configuration exists
   */
  isConfigured() {
    return this.validate().valid;
  }

  /**
   * Get safe configuration (without exposing API key in logs)
   * @returns {Object} Safe configuration object
   */
  getSafeConfig() {
    return {
      apiKey: this.apiKey ? '***' + this.apiKey.slice(-8) : 'NOT_SET',
      model: this.model,
      baseURL: this.baseURL,
      timeout: this.timeout
    };
  }
}

// Export singleton instance
const groqConfig = new GroqConfig();

export default groqConfig;
