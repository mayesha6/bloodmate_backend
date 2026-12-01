# DEVLOG.md — BloodMate Backend

> Development roadblocks, debugging steps, and fixes during the 2-day **RSL Spark2Ship** build (`bloodmate_backend`).

---

## Roadblock 1: Vercel Serverless Cold Starts & Missing EJS Email Templates
- **Roadblock:** When preparing the Express API for Vercel Serverless (`api/index.ts`), cold-start requests could hit route handlers before MongoDB/Redis connected, and Nodemailer could not find EJS templates in `dist/`.
- **I tried:** Checked the Express middleware order in `src/app.ts` and inspected what `tsc` and `vercel.json` emitted during builds.
- **I fixed it by:**
  - Adding an `ensureConnections()` middleware on `/api/v1` in `src/app.ts` to guarantee DB and Redis readiness on cold starts.
  - Updating `npm run build` in `package.json` to copy `src/app/utils/templates` into `dist/app/utils/templates`.
  - Adding `"includeFiles": ["src/app/utils/templates/**"]` inside `vercel.json`.

---

## Roadblock 2: External Service Failures & TypeScript Strictness in Redis Helpers
- **Roadblock:** OTP flows, email notifications, and Gemini AI parsing would fail in environments without live Redis, SMTP, or Gemini credentials—and strict `tsc` flagged return-type errors (`string | {}` vs `string | null`) in `src/app/config/redis.config.ts`.
- **I tried:** Reviewed error handling across `redis.config.ts`, `rateLimiter.ts`, `sendEmail.ts`, and `ai.services.ts`, and ran `tsc --noEmit` across both `src/` and `tests/`.
- **I fixed it by:**
  - Implementing safe fallbacks: `memoryKeyStore` when Redis is disconnected, preview-mode logging when SMTP is unconfigured, and a deterministic keyword/regex parser when Gemini API is unavailable.
  - Coercing `redisClient.get(key)` return values safely (`val !== null ? String(val) : null`) in `redis.config.ts`.

---

## Roadblock 3: Donor Privacy Gate + Jest/TypeScript Configuration Conflict
- **Roadblock:** Needed to enforce strict donor privacy (90-day donation cooldown check, neighborhood-only coordinate coarsening, phone privacy gate until acceptance) while running Jest integration tests without polluting `dist/` or triggering VS Code `@types/jest` errors in `tests/`.
- **I tried:** Excluded `tests/` from root `tsconfig.json`, which kept `dist/` clean, but caused VS Code's TypeScript server to flag Jest globals (`describe`, `it`, `expect`, `jest`) as errors in `tests/*.test.ts`.
- **I fixed it by:** Creating a dedicated `tests/tsconfig.json` extending `../tsconfig.json` with `"noEmit": true` and `"types": ["node", "jest"]`, and verifying all 4 Jest suites (18 tests) alongside `npm run build` and `npm run lint`.

---

## Demo Day Story (Key Backend Highlights)
1. **Production-Resilient Fallbacks:** Every external dependency (Redis, SMTP, Gemini AI) degrades gracefully to an in-memory or deterministic fallback so demos never crash.
2. **Privacy by Design:** Coordinates can be coarsened to neighborhood level and phone numbers remain gated until a donor explicitly accepts an emergency request.
3. **Clean Serverless Deployment:** Built with TypeScript strict mode, Zod validation, RBAC (`SUPER_ADMIN`, `ADMIN`, `USER`), and verified with 18 Jest + Supertest cases.
