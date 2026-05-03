// frontend/src/store/authStore.js
import { create } from 'zustand';

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: false,
  error: null,
  isInitialized: false,
  isAuthenticated: false,

  // Initialize auth from localStorage
  initializeAuth: () => {
    try {
      const token = localStorage.getItem('accessToken');
      const refresh = localStorage.getItem('refreshToken');
      const userData = localStorage.getItem('user');

      if (token && userData) {
        set({
          user: JSON.parse(userData),
          accessToken: token,
          refreshToken: refresh,
          isInitialized: true,
          isAuthenticated: true
        });
      } else {
        // Development mode: auto-authenticate for testing
        const devMode = new URLSearchParams(window.location.search).get('dev');
        if (devMode === 'test') {
          const mockToken = 'dev-test-token-' + Date.now();
          const mockUser = {
            id: 'dev-user-1',
            email: 'dev@testcase.ai',
            name: 'Dev User',
            role: 'QA_ANALYST'
          };
          
          localStorage.setItem('accessToken', mockToken);
          localStorage.setItem('refreshToken', mockToken);
          localStorage.setItem('user', JSON.stringify(mockUser));
          
          set({
            user: mockUser,
            accessToken: mockToken,
            refreshToken: mockToken,
            isInitialized: true,
            isAuthenticated: true
          });
        } else {
          set({ isInitialized: true, isAuthenticated: false });
        }
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      set({ isInitialized: true });
    }
  },

  // Login
  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        throw new Error('Login failed');
      }

      const data = await response.json();
      const { user, tokens } = data.data;

      localStorage.setItem('accessToken', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);
      localStorage.setItem('user', JSON.stringify(user));

      set({
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        isLoading: false,
        isAuthenticated: true
      });

      return true;
    } catch (error) {
      set({ 
        error: error.message, 
        isLoading: false 
      });
      return false;
    }
  },

  // Signup
  signup: async (email, password, organization) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('http://localhost:8000/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, organization })
      });

      if (!response.ok) {
        throw new Error('Signup failed');
      }

      const data = await response.json();
      const { user, tokens } = data.data;

      localStorage.setItem('accessToken', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);
      localStorage.setItem('user', JSON.stringify(user));

      set({
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        isLoading: false,
        isAuthenticated: true
      });

      return true;
    } catch (error) {
      set({ 
        error: error.message, 
        isLoading: false 
      });
      return false;
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false
    });
  }
}));
