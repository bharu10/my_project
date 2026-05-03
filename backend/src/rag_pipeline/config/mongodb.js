const mongoose = require('mongoose');
const logger = require('../../utils/logger');

/**
 * MongoDB connection configuration for RAG pipeline
 * Handles connection to MongoDB for knowledge base storage and retrieval
 * Now uses environment variables for all configuration
 */

const connectMongoDB = async () => {
  try {
    // Get configuration from environment variables
    const mongoUri = process.env.MONGODB_URI;
    const dbName = process.env.MONGODB_DB_NAME || 'db_testcases';
    const collectionName = process.env.MONGODB_COLLECTION_NAME || 'testcases';

    if (!mongoUri) {
      throw new Error('MONGODB_URI environment variable is not defined');
    }

    logger.info(`🔄 Connecting to MongoDB at: ${mongoUri.split('@')[0]}***@${mongoUri.split('@')[1]?.substring(0, 50)}...`);
    logger.info(`📦 Database: ${dbName}, Collection: ${collectionName}`);

    // MongoDB URI should already contain the database or we append it correctly.
    // If URI already ends with a slash, avoid producing a double-slash path.
    const appendDatabaseToUri = (uri, database) => {
      if (uri.includes('?')) {
        const [base, query] = uri.split('?');
        const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
        return `${normalizedBase}/${database}?${query}`;
      }
      const normalizedUri = uri.endsWith('/') ? uri.slice(0, -1) : uri;
      return `${normalizedUri}/${database}`;
    };

    let connectionUri = mongoUri;
    if (!mongoUri.includes(dbName)) {
      connectionUri = appendDatabaseToUri(mongoUri, dbName);
    }

    await mongoose.connect(connectionUri, {
      // Connection options for better performance and reliability
      maxPoolSize: 10, // Maintain up to 10 socket connections
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      retryWrites: true,
      w: 'majority',
    });

    console.log('✅ MongoDB connected successfully for RAG pipeline');
    logger.info(`✅ Connected to MongoDB database: ${dbName}`);

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
      logger.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('⚠️  MongoDB disconnected');
      logger.warn('MongoDB disconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('🔄 MongoDB connection closed through app termination');
      logger.info('MongoDB connection closed');
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Failed to connect to MongoDB:', error);
    logger.error('Failed to connect to MongoDB:', error);
    throw error;
  }
};

const disconnectMongoDB = async () => {
  try {
    await mongoose.connection.close();
    console.log('🔄 MongoDB disconnected successfully');
    logger.info('MongoDB disconnected successfully');
  } catch (error) {
    console.error('❌ Error disconnecting from MongoDB:', error);
    logger.error('Error disconnecting from MongoDB:', error);
    throw error;
  }
};

const getConnectionStatus = () => {
  return {
    readyState: mongoose.connection.readyState,
    name: mongoose.connection.name,
    host: mongoose.connection.host,
    port: mongoose.connection.port,
    database: process.env.MONGODB_DB_NAME || 'db_testcases',
    collection: process.env.MONGODB_COLLECTION_NAME || 'testcases',
    uri: process.env.MONGODB_URI ? `${process.env.MONGODB_URI.split('@')[0]}***` : 'Not configured',
  };
};

module.exports = {
  connectMongoDB,
  disconnectMongoDB,
  getConnectionStatus,
  connection: mongoose.connection,
}