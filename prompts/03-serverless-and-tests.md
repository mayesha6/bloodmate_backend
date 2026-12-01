# Prompt 03: Serverless Deployment, Redis Fallbacks & Test Suite

## Role
Tester & DevOps

## Prompt
```text
Context: Express + TypeScript backend deploying to Vercel Serverless (api/index.ts, vercel.json) with Redis OTP flows, Hostinger/Gmail SMTP, and Jest + Supertest tests.
Task:
1. Ensure MongoDB & Redis connections initialize cleanly on Vercel serverless cold starts and EJS email templates are bundled in dist/ and Vercel builds.
2. Provide safe Redis in-memory and SMTP preview fallbacks so local dev and CI run without live external credentials.
3. Configure Jest + Supertest tests (health, auth, OTP, RBAC, CRUD, AI/Geo) and fix TypeScript resolution for tests/ without emitting test files into dist/.
Done when: tsc -p tests/tsconfig.json --noEmit, npm run build, npm run lint, and npm test all pass with 0 errors.
```

## Outcome
Verified serverless bundling (`vercel.json`), added `tests/tsconfig.json`, fixed `redis.config.ts` strict typing, and passed all 4 Jest test suites (18 tests).
