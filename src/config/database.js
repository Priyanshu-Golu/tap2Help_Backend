const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    // Validate MongoDB URI
    if (!process.env.MONGODB_URI) {
      logger.error('MONGODB_URI is not defined in environment variables');
      logger.error('Please set MONGODB_URI in your .env file');
      logger.error('Example: MONGODB_URI=mongodb://localhost:27017/tap2help');
      process.exit(1);
    }

    // Basic validation of URI format
    const uri = process.env.MONGODB_URI.trim();
    if (uri.length < 10 || (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://'))) {
      logger.error(`Invalid MONGODB_URI format: ${uri.substring(0, 20)}...`);
      logger.error('MongoDB URI should start with mongodb:// or mongodb+srv://');
      logger.error('Example: mongodb://localhost:27017/tap2help');
      process.exit(1);
    }

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    logger.info(`Database: ${conn.connection.name}`);
  } catch (error) {
    logger.error('Database connection failed:');
    logger.error(`Error: ${error.message}`);
    
    if (error.message.includes('ENOTFOUND')) {
      logger.error('This usually means:');
      logger.error('1. MongoDB server is not running');
      logger.error('2. Invalid MongoDB connection string');
      logger.error('3. Network connectivity issues');
      logger.error('');
      logger.error('Please check your MONGODB_URI in .env file');
      logger.error('For local MongoDB: mongodb://localhost:27017/tap2help');
      logger.error('For MongoDB Atlas: mongodb+srv://username:password@cluster.mongodb.net/tap2help');
    }
    
    process.exit(1);
  }
};

module.exports = connectDB;
