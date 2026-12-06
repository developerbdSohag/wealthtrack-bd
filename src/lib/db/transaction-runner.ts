import mongoose from "mongoose";

/**
 * Executes work inside a MongoDB transaction when supported (Atlas / replica set),
 * falling back cleanly on standalone single-node MongoDB instances.
 */
export async function runWithOptionalTransaction<T>(
  work: (session: mongoose.ClientSession | undefined) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (
      message.includes("Transaction numbers are only allowed") ||
      message.includes("replica set")
    ) {
      return await work(undefined);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
