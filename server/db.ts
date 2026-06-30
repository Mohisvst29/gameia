import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;

if (!uri) {
  throw new Error("Please define the MONGODB_URI or DATABASE_URL environment variable inside .env");
}

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToDatabase(): Promise<Db> {
  if (db) return db;

  try {
    console.log("Connecting to MongoDB...");
    client = new MongoClient(uri);
    await client.connect();
    // Use 'gameia' as database name explicitly
    db = client.db("jam3eya");
    console.log("Successfully connected to MongoDB database: jam3eya");
    return db;
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error);
    throw error;
  }
}

export function getDb(): Db {
  if (!db) {
    throw new Error("Database not initialized. Call connectToDatabase() first.");
  }
  return db;
}
