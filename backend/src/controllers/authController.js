// src/controllers/authController.js
const authService = require('../services/authService');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

class AuthController {
  /**
   * User signup
   * POST /api/auth/signup
   */
  async signup(req, res, next) {
    try {
      const requestId = uuidv4();
      const { email, password, organization, name } = req.body;

      logger.info(`[${requestId}] Signup attempt`, { email, organization });

      // Use name if provided, otherwise use organization or email
      const userName = name || organization || email.split('@')[0];

      const result = await authService.signup(email, userName, password, organization);

      logger.info(`[${requestId}] Signup successful`, { userId: result.user.id });

      return res.status(201).json({
        success: true,
        data: {
          user: result.user,
          tokens: {
            accessToken: result.accessToken,
            refreshToken: result.refreshToken
          }
        },
        meta: { requestId }
      });
    } catch (error) {
      logger.error('Signup error:', error);
      next(error);
    }
  }

  /**
   * User login
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const requestId = uuidv4();
      const { email, password } = req.body;

      logger.info(`[${requestId}] Login attempt`, { email });

      const result = await authService.login(email, password);

      logger.info(`[${requestId}] Login successful`, { userId: result.user.id });

      return res.status(200).json({
        success: true,
        data: {
          user: result.user,
          tokens: result.tokens
        },
        meta: { requestId }
      });
    } catch (error) {
      logger.error('Login error:', error);
      next(error);
    }
  }

  /**
   * Refresh access token
   * POST /api/auth/refresh
   */
  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;

      logger.info('Token refresh attempt');

      const result = await authService.refreshToken(refreshToken);

      logger.info('Token refresh successful');

      return res.status(200).json({
        success: true,
        data: {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken
        }
      });
    } catch (error) {
      logger.error('Token refresh error:', error);
      next(error);
    }
  }

  /**
   * Get current user profile
   * GET /api/auth/me
   */
  async getProfile(req, res, next) {
    try {
      const userId = req.user.id;

      logger.info('Fetching user profile', { userId });

      const user = await authService.getUserById(userId);

      return res.status(200).json({
        success: true,
        data: { user }
      });
    } catch (error) {
      logger.error('Get profile error:', error);
      next(error);
    }
  }

  /**
   * Update user profile
   * PUT /api/auth/profile
   */
  async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const { organization, firstName, lastName } = req.body;

      logger.info('Updating user profile', { userId });

      const user = await authService.updateUserProfile(userId, {
        organization,
        firstName,
        lastName
      });

      return res.status(200).json({
        success: true,
        data: { user },
        message: 'Profile updated successfully'
      });
    } catch (error) {
      logger.error('Update profile error:', error);
      next(error);
    }
  }

  /**
   * Logout (client invalidates token)
   * POST /api/auth/logout
   */
  async logout(req, res, next) {
    try {
      const userId = req.user.id;

      logger.info('User logout', { userId });

      // Invalidate refresh token in DB
      await authService.invalidateRefreshToken(userId);

      return res.status(200).json({
        success: true,
        message: 'Logout successful'
      });
    } catch (error) {
      logger.error('Logout error:', error);
      next(error);
    }
  }
}

module.exports = new AuthController();
