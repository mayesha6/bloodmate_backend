import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Request, Response } from "express";
import expressSession from "express-session";
import passport from "passport";
import type {} from "./app/interfaces";
import { ensureConnections } from "./app/config/db";
import { envVars } from "./app/config/env";
import "./app/config/passport";
import { redisClient } from "./app/config/redis.config";
import { RedisSessionStore } from "./app/config/redisSessionStore";
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler";
import notFound from "./app/middlewares/notFound";
import { rateLimiter } from "./app/middlewares/rateLimiter";
import { router } from "./app/routes";

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security Headers
app.use((_req: Request, res: Response, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Global API Rate Limiter (Redis-backed when connected, memory fallback otherwise)
const apiLimiter = rateLimiter(
  15 * 60 * 1000,
  300,
  "Too many requests from this IP. Please try again later."
);
app.use("/api/v1", apiLimiter);

app.use(
  expressSession({
    store: new RedisSessionStore(),
    secret: envVars.EXPRESS_SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: envVars.NODE_ENV === "production",
      sameSite: "lax",
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = [envVars.FRONTEND_URL, envVars.FRONTEND_LOCALHOST_URL]
        .map((url) => url?.replace(/\/$/, ""))
        .filter(Boolean);
      const normalizedOrigin = origin?.replace(/\/$/, "");
      const isLocalhost = normalizedOrigin
        ? /^https?:\/\/localhost(:\d+)?$/.test(normalizedOrigin)
        : false;
      if (
        !normalizedOrigin ||
        allowed.includes(normalizedOrigin) ||
        isLocalhost
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure MongoDB & Redis are connected on Vercel serverless cold starts
app.use("/api/v1", async (_req: Request, _res: Response, next) => {
  try {
    await ensureConnections();
    next();
  } catch (err) {
    next(err);
  }
});

// Uptime Kuma / Health check endpoint
app.get("/api/v1/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    service: "BloodMate API",
    tagline: "Every Drop Matters",
    redis: redisClient?.isOpen ? "connected" : "fallback",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1", router);

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to BloodMate Backend API — Every Drop Matters",
  });
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;
