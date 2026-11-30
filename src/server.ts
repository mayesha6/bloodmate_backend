import { Server } from "http";
import app from "./app";
import { ensureConnections } from "./app/config/db";
import { envVars } from "./app/config/env";
import { redisClient } from "./app/config/redis.config";

let server: Server;

const startServer = async () => {
  try {
    await ensureConnections();
    console.log("Connected to MongoDB!");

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
