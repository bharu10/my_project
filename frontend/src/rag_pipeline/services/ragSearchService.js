/**
 * RAG Search Service
 * Handles searches against the MongoDB knowledge base
 */

class RAGSearchService {
  constructor() {
    this.baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
  }

  /**
   * Search for relevant test cases in MongoDB
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Search results
   */
  async searchTestcases(query, options = {}) {
    const {
      method = 'hybrid',
      limit = 5,
      threshold = 0.5
    } = options;

    try {
      const response = await fetch(`${this.baseUrl}/rag/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({
          query,
          searchMethod: method,
          limit,
          threshold
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Search failed');
      }

      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('RAG search error:', error);
      throw error;
    }
  }

  /**
   * Get regression test cases from knowledge base
   * @param {Object} userStory - User story for context
   * @param {Object} options - Retrieval options
   * @returns {Promise<Array>} Regression test cases
   */
  async getRegressionTestcases(userStory, options = {}) {
    const {
      count = 5,
      searchMethod = 'hybrid'
    } = options;

    try {
      const query = `${userStory.title} ${userStory.description}`;
      
      const response = await fetch(`${this.baseUrl}/rag/regression-testcases`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({
          query,
          count,
          searchMethod
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to retrieve regression test cases');
      }

      const data = await response.json();
      return data.testcases || [];
    } catch (error) {
      console.error('Error retrieving regression test cases:', error);
      throw error;
    }
  }

  /**
   * Get search method recommendations
   * @returns {Object} Available search methods with descriptions
   */
  getSearchMethodOptions() {
    return {
      vector: {
        label: '🎯 Vector Search (Semantic)',
        description: 'Finds semantically similar test cases using embeddings',
        icon: '🎯'
      },
      keyword: {
        label: '📚 Keyword Search (Exact)',
        description: 'Finds exact keyword matches in test cases',
        icon: '📚'
      },
      hybrid: {
        label: '🔀 Hybrid (Best of Both)',
        description: 'Combines semantic and keyword search for best results',
        icon: '🔀'
      }
    };
  }
}

// Export singleton instance
const ragSearchService = new RAGSearchService();

export default ragSearchService;
