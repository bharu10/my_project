// src/controllers/configController.js
const logger = require('../utils/logger');

class ConfigController {
  /**
   * Get environment configuration
   * GET /api/config/environment
   */
  async getEnvironmentConfig(req, res, next) {
    try {
      const config = {
        llmProvider: process.env.LLM_PROVIDER || 'groq',
        groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        openaiModel: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        azureOpenaiModel: process.env.AZURE_OPENAI_MODEL || 'gpt-3.5-turbo',
        enableRAG: process.env.ENABLE_RAG !== 'false',
        environment: process.env.NODE_ENV || 'development',
        version: process.env.APP_VERSION || '1.0.0'
      };

      logger.info('Config endpoint accessed', { config });

      return res.status(200).json({
        success: true,
        data: config,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error fetching environment config:', error);
      next(error);
    }
  }

  /**
   * Get LLM-specific configuration
   * GET /api/config/llm
   */
  async getLLMConfig(req, res, next) {
    try {
      const provider = process.env.LLM_PROVIDER || 'groq';
      let llmConfig = {
        provider,
        supportsStreaming: true,
        maxTokens: 2048,
        temperature: 0.7
      };

      // Provider-specific config
      if (provider === 'groq') {
        llmConfig = {
          ...llmConfig,
          model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          displayName: 'Groq LLaMA',
          description: 'Fast local inference with LLaMA models'
        };
      } else if (provider === 'openai') {
        llmConfig = {
          ...llmConfig,
          model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
          displayName: 'OpenAI GPT',
          description: 'OpenAI GPT models'
        };
      } else if (provider === 'azure') {
        llmConfig = {
          ...llmConfig,
          model: process.env.AZURE_OPENAI_MODEL || 'gpt-3.5-turbo',
          displayName: 'Azure OpenAI',
          description: 'Azure OpenAI deployment',
          endpoint: process.env.AZURE_OPENAI_ENDPOINT
        };
      }

      logger.info('LLM config endpoint accessed', { provider, model: llmConfig.model });

      return res.status(200).json({
        success: true,
        data: llmConfig,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error fetching LLM config:', error);
      next(error);
    }
  }
}

module.exports = new ConfigController();
