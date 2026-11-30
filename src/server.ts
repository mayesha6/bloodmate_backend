import { Server } from "http";
import mongoose from "mongoose";
import app from "./app";
import { envVars } from "./app/config/env";
import { connectRedis, redisClient } from "./app/config/redis.config";
import { seedSuperAdmin } from "./app/utils/seedSuperAdmin";

let server: Server;

const startServer = async () => {
  try {
    await connectRedis();
    await mongoose.connect(envVars.DB_URL);
    console.log("Connected to MongoDB!");

    await seedSuperAdmin();

    server = app.listen(Number(envVars.PORT), () => {
      console.log(`BloodMate API listening on port ${envVars.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

const shutdown = async (signal: string) => {
  console.log(`${signal} received. Shutting down BloodMate API...`);
  if (redisClient?.isOpen) {
    await redisClient.quit().catch(() => undefined);
  }
  if (server) {
    server.close(() => process.exit(0));
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
