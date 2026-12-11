const mongoose = require('mongoose');

let memoryServer = null;

const PLACEHOLDER_URI_PATTERN = /<[^>]+>/;

/**
 * Returns true when a MongoDB URI still contains template placeholders
 * such as <username>, <password>, or <cluster-url>.
 * @param {string} uri
 * @returns {boolean}
 */
function isPlaceholderUri(uri) {
  return PLACEHOLDER_URI_PATTERN.test(uri);
}

/**
 * Connects to MongoDB using process.env.MONGODB_URI when configured with a real URI,
 * or falls back cleanly to an in-memory MongoMemoryServer instance when unset,
 * placeholder text, or unreachable.
 * @returns {Promise<{ connection: typeof mongoose, mode: 'external' | 'memory' }>}
 */
const connectDB = async () => {
  const mongoUri =
    typeof process.env.MONGODB_URI === 'string' ? process.env.MONGODB_URI.trim() : '';

  if (!mongoUri) {
    console.log(
      'MONGODB_URI is unset. Falling back to mongodb-memory-server (databaseMode: "memory")...'
    );
  } else if (isPlaceholderUri(mongoUri)) {
    console.log(
      'MONGODB_URI contains placeholder values. Falling back to mongodb-memory-server (databaseMode: "memory")...'
    );
  } else {
    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(
        `MongoDB connected: ${conn.connection.host}/${conn.connection.name} (databaseMode: "external")`
      );
      return { connection: conn, mode: 'external' };
    } catch (err) {
      console.warn(
        `MongoDB connection failed (${err.message}). Falling back to mongodb-memory-server (databaseMode: "memory")...`
      );
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect().catch(() => {});
      }
    }
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  if (!memoryServer) {
    memoryServer = await MongoMemoryServer.create();
  }
  const memUri = memoryServer.getUri();
  const conn = await mongoose.connect(memUri);
  console.log(
    `In-memory MongoDB connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name} (databaseMode: "memory")`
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
module.exports.isPlaceholderUri = isPlaceholderUri;
