import mongoose from "mongoose";
import { seedSuperAdmin } from "../utils/seedSuperAdmin";
import { envVars } from "./env";
import { connectRedis } from "./redis.config";

declare global {
  // eslint-disable-next-line no-var
  var __bloodmateConnectPromise: Promise<void> | undefined;
}

/**
 * Ensures MongoDB, Redis, and SuperAdmin seed are initialized once per process
 * or warm Vercel serverless container. Skips external connections in Jest tests.
 */
export const ensureConnections = async (): Promise<void> => {
  if (envVars.NODE_ENV === "test") {
    return;
  }

  if (mongoose.connection.readyState === 1) {
    await connectRedis();
    return;
  }

  if (!global.__bloodmateConnectPromise) {
    global.__bloodmateConnectPromise = (async () => {
      await connectRedis();
      await mongoose.connect(envVars.DB_URL);
      await seedSuperAdmin();
    })().catch((err) => {
      global.__bloodmateConnectPromise = undefined;
      throw err;
    });
  }

  await global.__bloodmateConnectPromise;
};
