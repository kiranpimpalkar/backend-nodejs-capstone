require('dotenv').config();
const { MongoClient } = require('mongodb');
const logger = require('../logger');

const DEFAULT_DB_NAME = 'secondChance';
const ITEMS_COLLECTION = 'secondChanceItems';
const USERS_COLLECTION = 'users';

let clientInstance = null;
let dbInstance = null;
let indexesInitialized = false;

/**
 * Resolves the MongoDB connection URI from environment variables.
 * Supports both MONGO_URL and MONGODB_URI for deployment flexibility.
 * @returns {string}
 */
function resolveMongoUri() {
  const uri = process.env.MONGO_URL || process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Missing MongoDB URI: set MONGO_URL or MONGODB_URI in the environment.');
  }
  return uri;
}

/**
 * Ensures required unique and query indexes exist on core collections.
 * @param {import('mongodb').Db} db - Connected MongoDB database instance.
 * @returns {Promise<void>}
 */
async function ensureIndexes(db) {
  if (indexesInitialized) {
    return;
  }

  await db.collection(ITEMS_COLLECTION).createIndex({ id: 1 }, { unique: true });
  await db.collection(ITEMS_COLLECTION).createIndex({ category: 1 });
  await db.collection(USERS_COLLECTION).createIndex({ email: 1 }, { unique: true });
  indexesInitialized = true;
}

/**
 * Connects to MongoDB using a singleton client and returns the database instance.
 * @returns {Promise<import('mongodb').Db>}
 */
async function connectToDatabase() {
  if (dbInstance) {
    return dbInstance;
  }

  const mongoUri = resolveMongoUri();
  const dbName = process.env.MONGO_DB || DEFAULT_DB_NAME;

  const client = new MongoClient(mongoUri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
  });

  await client.connect();
  const db = client.db(dbName);

  await ensureIndexes(db);

  clientInstance = client;
  dbInstance = db;
  logger.info({ dbName }, 'Connected to MongoDB');

  return dbInstance;
}

/**
 * Closes the active MongoDB client connection and resets cached state.
 * @returns {Promise<void>}
 */
async function closeDatabase() {
  if (clientInstance) {
    await clientInstance.close();
    clientInstance = null;
    dbInstance = null;
    indexesInitialized = false;
    logger.info('Closed MongoDB connection');
  }
}

module.exports = connectToDatabase;
module.exports.connectToDatabase = connectToDatabase;
module.exports.closeDatabase = closeDatabase;
module.exports.COLLECTIONS = {
  ITEMS: ITEMS_COLLECTION,
  USERS: USERS_COLLECTION,
};
