// frontend/src/services/axiosInstance.js
/**
 * Axios-like HTTP client for API requests
 * Handles authentication tokens and common headers
 */

class HttpClient {
  constructor() {
    this.baseURL = 'http://localhost:3000/api';
  }

  /**
   * Get authorization headers
   */
  getHeaders() {
    const token = localStorage.getItem('accessToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  /**
   * Make GET request
   */
  async get(url, config = {}) {
    try {
      const response = await fetch(`${this.baseURL}${url}`, {
        method: 'GET',
        headers: this.getHeaders(),
        ...config
      });
      return this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Make POST request
   */
  async post(url, data = {}, config = {}) {
    try {
      const response = await fetch(`${this.baseURL}${url}`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(data),
        ...config
      });
      return this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Make PUT request
   */
  async put(url, data = {}, config = {}) {
    try {
      const response = await fetch(`${this.baseURL}${url}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(data),
        ...config
      });
      return this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Make DELETE request
   */
  async delete(url, config = {}) {
    try {
      const response = await fetch(`${this.baseURL}${url}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
        ...config
      });
      return this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Handle response
   */
  async handleResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.message || `HTTP ${response.status}`);
      error.response = { status: response.status, data };
      throw error;
    }

    return { data, status: response.status, ok: response.ok };
  }
}

export default new HttpClient();
