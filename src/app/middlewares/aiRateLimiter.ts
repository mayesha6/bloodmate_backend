import { rateLimiter } from "./rateLimiter";

export const aiRateLimiter = rateLimiter(
  15 * 60 * 1000,
  30,
  "AI request limit reached. Please wait a few minutes and try again."
);
