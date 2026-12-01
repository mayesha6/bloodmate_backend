import { createClient, RedisClientType } from "redis";
import { envVars } from "./env";

const isRedisConfigured = Boolean(
  envVars.REDIS.HOST && envVars.NODE_ENV !== "test"
);

export const redisClient: RedisClientType | null = isRedisConfigured
  ? createClient({
      username: envVars.REDIS.USERNAME,
      password: envVars.REDIS.PASSWORD,
      socket: {
        host: envVars.REDIS.HOST,
        port: envVars.REDIS.PORT,
        reconnectStrategy: (retries) => {
          if (retries > 5) return new Error("Redis max retries reached");
          return Math.min(retries * 200, 2000);
        },
      },
    })
  : null;

if (redisClient) {
  redisClient.on("error", (err) => {
    console.warn("Redis Client Warning:", err?.message || err);
  });
}

export const connectRedis = async (): Promise<void> => {
  if (!redisClient) return;
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
      console.log("Redis Connected!");
    }
  } catch (err: any) {
    console.warn("Redis connection skipped (using fallback):", err?.message);
  }
};

// In-memory TTL fallback for tests or when Redis is offline
const memoryKeyStore = new Map<string, { value: string; expiresAt: number }>();

export const redisSetEx = async (
  key: string,
  value: string,
  ttlSeconds: number
): Promise<void> => {
  if (redisClient?.isOpen) {
    await redisClient.set(key, value, { EX: ttlSeconds });
    return;
  }
  memoryKeyStore.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
};

export const redisGet = async (key: string): Promise<string | null> => {
  if (redisClient?.isOpen) {
    const val = await redisClient.get(key);
    return val !== null ? String(val) : null;
  }
  const entry = memoryKeyStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    memoryKeyStore.delete(key);
    return null;
  }
  return entry.value;
};

export const redisDel = async (key: string): Promise<void> => {
  if (redisClient?.isOpen) {
    await redisClient.del(key);
    return;
  }
  memoryKeyStore.delete(key);
};

export const redisGetDel = async (key: string): Promise<string | null> => {
  if (redisClient?.isOpen) {
    if (typeof (redisClient as any).getDel === "function") {
      return (redisClient as any).getDel(key);
    }
    const val = await redisClient.get(key);
    if (val !== null) await redisClient.del(key);
    return val !== null ? String(val) : null;
  }
  const val = await redisGet(key);
  if (val !== null) memoryKeyStore.delete(key);
  return val;
};
