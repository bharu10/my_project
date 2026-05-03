const logger = require('../../utils/logger');

/**
 * Query Preprocessing Service for RAG Pipeline
 * Handles query analysis, entity extraction, intent classification, and query expansion
 */

class QueryPreprocessingService {
  constructor() {
    const llmProvider = process.env.LLM_PROVIDER || 'groq';
    if (llmProvider === 'groq') {
      logger.info('✓ Using GROQ LLM provider for query preprocessing');
    }
    this.llmProvider = llmProvider;
    this.openai = null; // OpenAI not configured with GROQ - will use fallback
  }

  /**
   * Preprocess user story query for RAG retrieval
   * @param {Object} userStory - User story data
   * @returns {Object} - Preprocessed query data
   */
  async preprocessQuery(userStory) {
    try {
      const { title, description, acceptanceCriteria = [] } = userStory;

      // Combine all text for analysis
      const fullText = [title, description, ...acceptanceCriteria].filter(Boolean).join(' ');

      // Extract entities and classify intent
      const analysis = await this.analyzeQuery(fullText);

      // Expand query with related terms
      const expandedQuery = await this.expandQuery(fullText, analysis);

      // Generate search terms for different search methods
      const searchTerms = this.generateSearchTerms(analysis, expandedQuery);

      return {
        originalQuery: fullText,
        analysis,
        expandedQuery,
        searchTerms,
        filters: this.generateFilters(analysis),
      };

    } catch (error) {
      logger.error('Error preprocessing query:', error);
      // Fallback to basic preprocessing
      return this.fallbackPreprocessing(userStory);
    }
  }

  /**
   * Analyze query using LLM for entity extraction and intent classification
   * @param {string} text - Query text
   * @returns {Object} - Analysis results
   */
  async analyzeQuery(text) {
    if (!this.openai) {
      return this.fallbackAnalysis(text);
    }

    const prompt = `
Analyze the following user story for test case generation. Extract key information:

User Story: "${text}"

Please provide a JSON response with:
{
  "intent": "The main intent (e.g., 'create_account', 'purchase_product', 'login', 'search')",
  "entities": ["list", "of", "key", "entities", "mentioned"],
  "domain": "inferred domain (e-commerce, banking, healthcare, social-media, education, travel, general)",
  "testTypes": ["unit", "integration", "e2e", "api", "ui"],
  "keywords": ["important", "keywords", "for", "search"],
  "scenarioTypes": ["POSITIVE", "NEGATIVE", "EDGE"]
}

Be specific and focus on testing-relevant information.
`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 500,
      });

      const content = response.choices[0].message.content;
      const analysis = JSON.parse(content.replace(/```json\n?|\n?```/g, ''));

      return {
        intent: analysis.intent || 'general_functionality',
        entities: analysis.entities || [],
        domain: analysis.domain || 'general',
        testTypes: analysis.testTypes || ['e2e', 'integration'],
        keywords: analysis.keywords || [],
        scenarioTypes: analysis.scenarioTypes || ['POSITIVE', 'NEGATIVE'],
      };

    } catch (error) {
      logger.error('Error analyzing query with LLM:', error);
      return this.fallbackAnalysis(text);
    }
  }

  /**
   * Expand query with related terms and synonyms
   * @param {string} originalText - Original query text
   * @param {Object} analysis - Analysis results
   * @returns {string} - Expanded query
   */
  async expandQuery(originalText, analysis) {
    const expansionTerms = {
      'login': ['authenticate', 'sign in', 'log in', 'access', 'credentials'],
      'register': ['signup', 'create account', 'join', 'enroll'],
      'purchase': ['buy', 'checkout', 'order', 'payment', 'transaction'],
      'search': ['find', 'query', 'lookup', 'filter'],
      'profile': ['account', 'settings', 'personal info', 'user data'],
      'cart': ['basket', 'shopping cart', 'items', 'products'],
    };

    let expanded = originalText;

    // Add synonyms for key terms
    analysis.entities.forEach(entity => {
      const synonyms = expansionTerms[entity.toLowerCase()] || [];
      if (synonyms.length > 0) {
        expanded += ' ' + synonyms.join(' ');
      }
    });

    // Add domain-specific terms
    const domainTerms = this.getDomainTerms(analysis.domain);
    expanded += ' ' + domainTerms.join(' ');

    return expanded;
  }

  /**
   * Get domain-specific search terms
   * @param {string} domain - Domain name
   * @returns {Array<string>} - Domain terms
   */
  getDomainTerms(domain) {
    const domainTerms = {
      'e-commerce': ['product', 'inventory', 'shipping', 'discount', 'coupon'],
      'banking': ['account balance', 'transfer', 'deposit', 'withdrawal', 'statement'],
      'healthcare': ['appointment', 'prescription', 'medical record', 'insurance'],
      'social-media': ['timeline', 'notification', 'friend', 'group', 'content'],
      'education': ['assignment', 'grade', 'course', 'enrollment', 'certificate'],
      'travel': ['booking', 'reservation', 'itinerary', 'check-in', 'boarding pass'],
      'general': ['functionality', 'feature', 'user', 'system', 'data'],
    };

    return domainTerms[domain] || domainTerms['general'];
  }

  /**
   * Generate search terms for different retrieval methods
   * @param {Object} analysis - Analysis results
   * @param {string} expandedQuery - Expanded query
   * @returns {Object} - Search terms
   */
  generateSearchTerms(analysis, expandedQuery) {
    return {
      // For vector search - semantic meaning
      semantic: expandedQuery,

      // For keyword search - exact terms
      keywords: [
        ...analysis.entities,
        ...analysis.keywords,
        analysis.intent,
      ].filter(Boolean),

      // For hybrid search - combination
      hybrid: {
        required: analysis.entities.slice(0, 2), // Most important entities
        optional: analysis.keywords,
      },

      // For filtering
      filters: {
        domain: analysis.domain,
        testTypes: analysis.testTypes,
        scenarioTypes: analysis.scenarioTypes,
      },
    };
  }

  /**
   * Generate MongoDB filters based on analysis
   * @param {Object} analysis - Analysis results
   * @returns {Object} - MongoDB filter object
   */
  generateFilters(analysis) {
    const filters = {
      approvalStatus: 'approved',
    };

    if (analysis.domain && analysis.domain !== 'general') {
      filters.domain = analysis.domain;
    }

    if (analysis.testTypes && analysis.testTypes.length > 0) {
      filters.testLevel = { $in: analysis.testTypes };
    }

    return filters;
  }

  /**
   * Fallback analysis when OpenAI is not available
   * @param {string} text - Query text
   * @returns {Object} - Basic analysis
   */
  fallbackAnalysis(text) {
    const lowerText = text.toLowerCase();

    // Basic intent detection
    let intent = 'general_functionality';
    if (lowerText.includes('login') || lowerText.includes('sign in')) intent = 'login';
    else if (lowerText.includes('register') || lowerText.includes('sign up')) intent = 'register';
    else if (lowerText.includes('purchase') || lowerText.includes('buy')) intent = 'purchase_product';
    else if (lowerText.includes('search') || lowerText.includes('find')) intent = 'search';

    // Basic entity extraction
    const entities = [];
    const entityPatterns = ['user', 'account', 'product', 'cart', 'payment', 'email', 'password'];
    entityPatterns.forEach(entity => {
      if (lowerText.includes(entity)) entities.push(entity);
    });

    // Domain inference
    let domain = 'general';
    if (lowerText.includes('shopping') || lowerText.includes('cart') || lowerText.includes('product')) domain = 'e-commerce';
    else if (lowerText.includes('account') || lowerText.includes('transaction')) domain = 'banking';
    else if (lowerText.includes('patient') || lowerText.includes('medical')) domain = 'healthcare';

    return {
      intent,
      entities,
      domain,
      testTypes: ['e2e', 'integration'],
      keywords: entities,
      scenarioTypes: ['POSITIVE', 'NEGATIVE', 'EDGE'],
    };
  }
}

module.exports = new QueryPreprocessingService();