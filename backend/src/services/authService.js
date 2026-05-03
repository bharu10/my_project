// src/services/authService.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const logger = require('../utils/logger');

class AuthService {
  /**
   * Register a new user
   */
  async signup(email, name, password, organization = null) {
    try {
      // If DB is not connected (mock mode), return a mock user and tokens
      if (!db.isConnected()) {
        const mockUser = {
          id: uuidv4(),
          email,
          name,
          role: 'QA_ANALYST'
        };

        const accessToken = jwt.sign(
          { id: mockUser.id, email: mockUser.email, role: mockUser.role },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '60m' }
        );

        const refreshToken = jwt.sign(
          { id: mockUser.id },
          process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
          { expiresIn: '7d' }
        );

        logger.info(`Mock user registered: ${email}`);
        return { accessToken, refreshToken, user: mockUser };
      }

      // Check if user already exists
      const existingUser = await db.query(
        'SELECT id FROM users WHERE email = $1',
        [email]
      );

      if (existingUser.rows.length > 0) {
        throw {
          code: 'EMAIL_EXISTS',
          message: 'Email is already registered',
          statusCode: 409
        };
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user
      const userId = uuidv4();
      const result = await db.query(
        `INSERT INTO users (id, email, name, password_hash, organization_id) 
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, name, role`,
        [userId, email, name, passwordHash, organization]
      );

      const user = result.rows[0];

      // Generate tokens
      const accessToken = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '60m' }
      );

      const refreshToken = jwt.sign(
        { id: user.id },
        process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
        { expiresIn: '7d' }
      );

      logger.info(`User registered: ${email}`);
      
      return {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        }
      };
    } catch (error) {
      logger.error('Signup error:', error);
      throw error;
    }
  }

  /**
   * Login user and generate tokens
   */
  async login(email, password) {
    try {
      // If DB is not connected (mock mode), accept dev-login and return mock user
      if (!db.isConnected()) {
        const mockUser = {
          id: uuidv4(),
          email,
          name: email.split('@')[0],
          role: 'QA_ANALYST'
        };

        const accessToken = jwt.sign(
          { id: mockUser.id, email: mockUser.email, role: mockUser.role },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '60m' }
        );

        const refreshToken = jwt.sign(
          { id: mockUser.id },
          process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
          { expiresIn: '7d' }
        );

        logger.info(`Mock user logged in: ${email}`);
        return { accessToken, refreshToken, user: mockUser, tokens: { accessToken, refreshToken } };
      }

      // Find user
      const result = await db.query(
        'SELECT id, email, name, password_hash, role FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        throw {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
          statusCode: 401
        };
      }

      const user = result.rows[0];

      // Verify password
      const passwordMatch = await bcrypt.compare(password, user.password_hash);
      if (!passwordMatch) {
        throw {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
          statusCode: 401
        };
      }

      // Generate tokens
      const accessToken = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '60m' }
      );

      const refreshToken = jwt.sign(
        { id: user.id },
        process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
        { expiresIn: '7d' }
      );

      logger.info(`User logged in: ${email}`);
      return {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        },
        tokens: { accessToken, refreshToken }
      };
    } catch (error) {
      logger.error('Login error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      const decoded = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET || 'your-refresh-secret'
      );

      // Get user info
      const result = await db.query(
        'SELECT id, email, role FROM users WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length === 0) {
        throw {
          code: 'INVALID_TOKEN',
          message: 'User not found',
          statusCode: 401
        };
      }

      const user = result.rows[0];

      // Generate new access token
      const newAccessToken = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '60m' }
      );

      return { accessToken: newAccessToken };
    } catch (error) {
      logger.error('Token refresh error:', error);
      throw {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired refresh token',
        statusCode: 401
      };
    }
  }
}

module.exports = new AuthService();
