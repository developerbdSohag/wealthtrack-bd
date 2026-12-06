import mongoose from "mongoose";
import { getServerEnv } from "@/lib/env";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const globalCache: MongooseCache = globalThis.mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!globalThis.mongooseCache) {
  globalThis.mongooseCache = globalCache;
}

export type DatabaseConnectionState =
  | "connected"
  | "connecting"
  | "disconnected"
  | "not_configured";

/**
 * Returns a cached Mongoose connection safe for Next.js App Router and Vercel serverless functions.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  const { MONGODB_URI } = getServerEnv();
  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not configured. Add it to .env.local to enable database persistence."
    );
  }

  if (globalCache.conn) {
    return globalCache.conn;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
  }

  try {
    globalCache.conn = await globalCache.promise;
    return globalCache.conn;
  } catch (error) {
    globalCache.promise = null;
    throw error;
  }
}

/**
 * Reports database connectivity status without throwing when MONGODB_URI is absent.
 */
export async function getDatabaseStatus(): Promise<{
  state: DatabaseConnectionState;
  configured: boolean;
  message: string;
}> {
  const { MONGODB_URI } = getServerEnv();

  if (!MONGODB_URI) {
    return {
      state: "not_configured",
      configured: false,
      message: "MONGODB_URI is not set yet in environment variables.",
    };
  }

  try {
    const conn = await connectToDatabase();
    const readyState = conn.connection.readyState;
    if (readyState === 1) {
      return {
        state: "connected",
        configured: true,
        message: "Connected to MongoDB.",
      };
    }
    return {
      state: readyState === 2 ? "connecting" : "disconnected",
      configured: true,
      message: `Mongoose readyState: ${readyState}`,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown MongoDB connection error";
    return {
      state: "disconnected",
      configured: true,
      message,
    };
  }
}
