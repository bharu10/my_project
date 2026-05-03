// frontend/src/services/configService.js

class ConfigService {
  constructor() {
    this.cache = null;
    this.cacheTime = null;
    this.cacheDuration = 5 * 60 * 1000; // Cache for 5 minutes
  }

  /**
   * Get environment configuration from backend
   */
  async getEnvironmentConfig() {
    // Return cached config if still valid
    if (this.cache && this.cacheTime && Date.now() - this.cacheTime < this.cacheDuration) {
      console.log('📦 Using cached environment config');
      return this.cache;
    }

    try {
      console.log('📡 Fetching environment config from backend...');
      const response = await fetch('http://localhost:8000/api/config/environment');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch config: ${response.status}`);
      }

      const data = await response.json();
      this.cache = data.data;
      this.cacheTime = Date.now();
      
      console.log('✅ Environment config fetched:', data.data);
      return data.data;
    } catch (error) {
      console.warn('⚠️  Failed to fetch environment config, using defaults:', error.message);
      // Return default config on error
      return {
        llmProvider: 'groq',
        groqModel: 'llama-3.3-70b-versatile',
        openaiModel: 'gpt-3.5-turbo',
        azureOpenaiModel: 'gpt-3.5-turbo',
        enableRAG: true,
        environment: 'development'
      };
    }
  }

  /**
   * Get LLM-specific configuration
   */
  async getLLMConfig() {
    try {
      console.log('📡 Fetching LLM config from backend...');
      const response = await fetch('http://localhost:8000/api/config/llm');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch LLM config: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ LLM config fetched:', data.data);
      return data.data;
    } catch (error) {
      console.warn('⚠️  Failed to fetch LLM config, using defaults:', error.message);
      // Return default config on error
      return {
        provider: 'groq',
        model: 'llama-3.3-70b-versatile',
        displayName: 'Groq LLaMA',
        description: 'Fast local inference with LLaMA models',
        supportsStreaming: true,
        maxTokens: 2048,
        temperature: 0.7
      };
    }
  }

  /**
   * Get formatted display string for the model
   */
  async getModelDisplayString() {
    const config = await this.getLLMConfig();
    const provider = config.provider || 'Groq';
    const model = config.model || 'llama-3.3-70b-versatile';
    return `${provider.toUpperCase()} ${model}`;
  }

  /**
   * Clear cache (useful when config changes)
   */
  clearCache() {
    this.cache = null;
    this.cacheTime = null;
    console.log('🗑️  Config cache cleared');
  }
}

export default new ConfigService();
