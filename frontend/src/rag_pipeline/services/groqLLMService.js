/**
 * Groq LLM Service
 * Handles all communication with Groq API via backend proxy
 */

import groqConfig from '../config/groqConfig';

class GroqLLMService {
  constructor() {
    this.config = groqConfig;
    this.baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
  }

  /**
   * Generate completion using Groq LLM
   * @param {string} prompt - The prompt to send to the LLM
   * @param {Object} options - Additional options
   * @returns {Promise<string>} Generated completion
   */
  async generateCompletion(prompt, options = {}) {
    if (!this.config.isConfigured()) {
      throw new Error('Groq configuration is incomplete');
    }

    try {
      const response = await fetch(`${this.baseUrl}/rag/llm-completion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({
          prompt,
          model: this.config.model,
          ...options
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to generate completion');
      }

      const data = await response.json();
      return data.completion || data.content;
    } catch (error) {
      console.error('Groq completion error:', error);
      throw error;
    }
  }

  /**
   * Generate test cases using Groq with RAG context
   * @param {Object} userStory - User story data
   * @param {Array<string>} ragContext - RAG retrieved context
   * @param {Object} options - Generation options
   * @returns {Promise<Array>} Generated test cases
   */
  async generateTestCasesWithRAG(userStory, ragContext = [], options = {}) {
    const systemPrompt = `You are an expert QA engineer. Generate comprehensive test cases based on the user story and relevant context.`;

    const contextStr = ragContext.length > 0 
      ? `\n\nRelated test cases for reference:\n${ragContext.map((ctx, i) => `${i + 1}. ${ctx}`).join('\n')}`
      : '';

    const userPrompt = `
User Story:
Title: ${userStory.title}
Description: ${userStory.description}
Acceptance Criteria:
${userStory.acceptanceCriteria.map((ac, i) => `${i + 1}. ${ac}`).join('\n')}
${contextStr}

Generate test cases based on the above. Return as JSON array.
`;

    try {
      const completion = await this.generateCompletion(userPrompt, {
        systemPrompt,
        temperature: options.temperature || 0.7,
        maxTokens: options.maxTokens || 2000
      });

      // Parse JSON from response
      const jsonMatch = completion.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      return [{ description: completion }];
    } catch (error) {
      console.error('Error generating test cases with RAG:', error);
      throw error;
    }
  }

  /**
   * Get Groq model info
   * @returns {Object} Model information
   */
  getModelInfo() {
    return {
      name: this.config.model,
      provider: 'Groq',
      configured: this.config.isConfigured(),
      safeConfig: this.config.getSafeConfig()
    };
  }
}

// Export singleton instance
const groqLLMService = new GroqLLMService();

export default groqLLMService;
