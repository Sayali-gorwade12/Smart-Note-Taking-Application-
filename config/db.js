import mongoose from 'mongoose';

let usingMongo = false;

/**
 * Connect to MongoDB if available; otherwise fall back to local JSON persistence
 * so the Express REST API stays functional without requiring a local mongod service.
 */
export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smartnotes';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
    usingMongo = true;
    console.log(`[DB] Connected to MongoDB at ${uri}`);
  } catch (err) {
    usingMongo = false;
    console.warn(`[DB] MongoDB unavailable (${err.message}). Using local JSON store fallback.`);
  }
  return usingMongo;
}

export function isMongoConnected() {
  return usingMongo && mongoose.connection.readyState === 1;
}
