import session from "express-session";
import { redisClient } from "./redis.config";

export class RedisSessionStore extends session.Store {
  private prefix: string;
  private memoryFallback = new Map<string, { value: session.SessionData; expiresAt: number }>();

  constructor(prefix = "bloodmate:sess:") {
    super();
    this.prefix = prefix;
  }

  get(
    sid: string,
    callback: (err?: any, sessionData?: session.SessionData | null) => void
  ): void {
    if (!redisClient || !redisClient.isOpen) {
      const entry = this.memoryFallback.get(this.prefix + sid);
      if (!entry || entry.expiresAt < Date.now()) {
        this.memoryFallback.delete(this.prefix + sid);
        return callback(null, null);
      }
      return callback(null, entry.value);
    }

    redisClient
      .get(this.prefix + sid)
      .then((data) => {
        if (!data) return callback(null, null);
        callback(null, JSON.parse(String(data)));
      })
      .catch((err) => callback(err));
  }

  set(
    sid: string,
    sessionData: session.SessionData,
    callback?: (err?: any) => void
  ): void {
    const ttl = sessionData.cookie?.maxAge
      ? Math.ceil(sessionData.cookie.maxAge / 1000)
      : 86400;

    if (!redisClient || !redisClient.isOpen) {
      this.memoryFallback.set(this.prefix + sid, {
        value: sessionData,
        expiresAt: Date.now() + ttl * 1000,
      });
      if (callback) callback();
      return;
    }

    redisClient
      .set(this.prefix + sid, JSON.stringify(sessionData), { EX: ttl })
      .then(() => {
        if (callback) callback();
      })
      .catch((err) => {
        if (callback) callback(err);
      });
  }

  destroy(sid: string, callback?: (err?: any) => void): void {
    if (!redisClient || !redisClient.isOpen) {
      this.memoryFallback.delete(this.prefix + sid);
      if (callback) callback();
      return;
    }

    redisClient
      .del(this.prefix + sid)
      .then(() => {
        if (callback) callback();
      })
      .catch((err) => {
        if (callback) callback(err);
      });
  }

  touch(
    sid: string,
    sessionData: session.SessionData,
    callback?: (err?: any) => void
  ): void {
    const ttl = sessionData.cookie?.maxAge
      ? Math.ceil(sessionData.cookie.maxAge / 1000)
      : 86400;

    if (!redisClient || !redisClient.isOpen) {
      const entry = this.memoryFallback.get(this.prefix + sid);
      if (entry) entry.expiresAt = Date.now() + ttl * 1000;
      if (callback) callback();
      return;
    }

    redisClient
      .expire(this.prefix + sid, ttl)
      .then(() => {
        if (callback) callback();
      })
      .catch((err) => {
        if (callback) callback(err);
      });
  }
}
