// frontend/src/services/automationService.js
import axiosInstance from './axiosInstance';

class AutomationService {
  /**
   * Generate code from recording, testcase, or manual steps
   */
  async generateCode(mode, input, language, framework) {
    try {
      console.log('🚀 Calling generateCode:', { mode, language, framework, inputKeys: Object.keys(input) });
      const response = await axiosInstance.post('/automation/generate', {
        mode,
        input,
        language,
        framework
      });

      console.log('✅ generateCode response:', response);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.message || 'Code generation failed');
    } catch (error) {
      console.error('❌ Generate code error:', error);
      const message = error.message || error.data?.message || 'Code generation failed';
      throw new Error(message);
    }
  }

  /**
   * Save automation recording
   */
  async saveRecording(recordingData) {
    try {
      const response = await axiosInstance.post('/automation/record', recordingData);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.message || 'Recording save failed');
    } catch (error) {
      console.error('Save recording error:', error);
      throw error.response?.data || error;
    }
  }

  /**
   * Get all recordings for a story
   */
  async getRecordings(storyId, limit = 20, offset = 0) {
    try {
      const response = await axiosInstance.get(`/automation/story/${storyId}`, {
        params: { limit, offset }
      });

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error('Failed to fetch recordings');
    } catch (error) {
      console.error('Get recordings error:', error);
      throw error.response?.data || error;
    }
  }

  /**
   * Get single recording
   */
  async getRecording(recordingId) {
    try {
      const response = await axiosInstance.get(`/automation/${recordingId}`);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error('Failed to fetch recording');
    } catch (error) {
      console.error('Get recording error:', error);
      throw error.response?.data || error;
    }
  }

  /**
   * Execute generated code
   */
  async executeCode(code, language, recordingId = null) {
    try {
      const response = await axiosInstance.post('/automation/execute', {
        recordingId,
        code,
        language
      });

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.message || 'Code execution failed');
    } catch (error) {
      console.error('Execute code error:', error);
      throw error.response?.data || error;
    }
  }

  /**
   * Fix code with MCP Healer
   */
  async fixCode(code, error, language, recordingId = null) {
    try {
      const response = await axiosInstance.post('/automation/fix', {
        recordingId,
        code,
        error,
        language
      });

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.message || 'Code fix failed');
    } catch (error) {
      console.error('Fix code error:', error);
      throw error.response?.data || error;
    }
  }

  /**
   * Update recording
   */
  async updateRecording(recordingId, updates) {
    try {
      const response = await axiosInstance.put(`/automation/${recordingId}`, updates);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error('Failed to update recording');
    } catch (error) {
      console.error('Update recording error:', error);
      throw error.response?.data || error;
    }
  }

  /**
   * Delete recording
   */
  async deleteRecording(recordingId) {
    try {
      const response = await axiosInstance.delete(`/automation/${recordingId}`);

      if (response.data.success) {
        return response.data;
      }
      throw new Error('Failed to delete recording');
    } catch (error) {
      console.error('Delete recording error:', error);
      throw error.response?.data || error;
    }
  }

  /**
   * Export code to file
   */
  exportCodeToFile(code, language, fileName = null) {
    const ext = this.getFileExtension(language);
    const filename = fileName || `automation-test-${Date.now()}.${ext}`;

    const element = document.createElement('a');
    const file = new Blob([code], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  }

  /**
   * Get file extension for language
   */
  getFileExtension(language) {
    const extensions = {
      javascript: 'js',
      python: 'py',
      java: 'java',
      typescript: 'ts',
      csharp: 'cs',
      ruby: 'rb',
      go: 'go'
    };
    return extensions[language] || 'txt';
  }

  /**
   * Copy code to clipboard
   */
  copyToClipboard(code) {
    return navigator.clipboard.writeText(code);
  }
}

export default new AutomationService();
