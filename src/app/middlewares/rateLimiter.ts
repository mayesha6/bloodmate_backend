import { NextFunction, Request, Response } from "express";
import { envVars } from "../config/env";
import { redisClient } from "../config/redis.config";
import AppError from "../errorHelpers/AppError";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export const rateLimiter = (
  windowMs: number,
  maxRequests: number,
  message = "Too many requests. Please try again later."
) => {
  const buckets = new Map<string, RateLimitBucket>();

  return async (req: Request, _res: Response, next: NextFunction) => {
    if (envVars.NODE_ENV === "test") {
      return next();
    }

    const ip = req.ip || req.socket.remoteAddress || "unknown";

    if (redisClient && redisClient.isOpen) {
      try {
        const redisKey = `bloodmate:rl:${req.baseUrl || "api"}:${ip}`;
        const count = await redisClient.incr(redisKey);
        if (count === 1) {
          await redisClient.pExpire(redisKey, windowMs);
        }
        if (count > maxRequests) {
          return next(new AppError(429, message));
        }
        return next();
      } catch {
        // Fall through to in-memory limiter if Redis command fails transiently
      }
    }

    const now = Date.now();
    const existing = buckets.get(ip);

    if (!existing || now > existing.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (existing.count >= maxRequests) {
      return next(new AppError(429, message));
    }

    existing.count += 1;
    next();
  };
};
