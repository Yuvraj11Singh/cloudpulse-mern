const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connects to MongoDB using MONGODB_URI when available and reachable,
 * falling back seamlessly to an in-memory MongoMemoryServer instance.
 * @returns {Promise<{ connection: typeof mongoose, mode: 'external' | 'memory' }>}
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI && process.env.MONGODB_URI.trim();

  if (mongoUri) {
    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 4000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return { connection: conn, mode: 'external' };
    } catch (err) {
      console.warn(
        `MongoDB connection failed (${err.message}). Falling back to mongodb-memory-server...`
      );
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect().catch(() => {});
      }
    }
  } else {
    console.log('MONGODB_URI not set. Starting mongodb-memory-server...');
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  if (!memoryServer) {
    memoryServer = await MongoMemoryServer.create();
  }
  const memUri = memoryServer.getUri();
  const conn = await mongoose.connect(memUri);
  console.log(
    `In-memory MongoDB connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`
  );
  return { connection: conn, mode: 'memory' };
};

/**
 * Closes Mongoose connection and stops any active in-memory MongoDB instance.
 */
const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.disconnectDB = disconnectDB;
