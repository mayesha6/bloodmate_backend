# CLAUDE.md — BloodMate Backend Rules

## Project Overview
- **Name:** BloodMate Backend (*Every Drop Matters*)
- **Goal:** REST API for blood donor discovery, privacy-safe matching, Redis OTP flows, and Gemini AI emergency blood request structuring.
- **Stack:** Node.js, TypeScript, Express.js (`/api/v1`), MongoDB + Mongoose, Redis (in-memory fallback), Passport (`local`, `google-oauth20`), Zod, JWT + bcryptjs, Cloudinary + Multer (`memoryStorage`), Nodemailer + EJS, Google Gemini API, Jest + Supertest.

## Coding Rules
1. Every domain module lives under `src/app/modules/<module>/` with `*.interface.ts`, `*.model.ts`, `*.constant.ts`, `*.validation.ts`, `*.services.ts`, `*.controller.ts`, `*.routes.ts`.
2. Wrap all async route handlers with `catchAsync` and respond using `sendResponse`.
3. Validate all request bodies with Zod schemas via `validateRequest(...)`.
4. Enforce RBAC on protected endpoints using `checkAuth(...roles)` (`SUPER_ADMIN`, `ADMIN`, `USER`).
5. Never expose `password`, `picturePublicId`, or unaccepted phone numbers in public/unauthenticated responses.
6. Use Cloudinary (`cloudinary.config.ts`) for file uploads—never AWS S3.
7. Keep `tests/` excluded from production build (`tsconfig.json`) and type-checked via `tests/tsconfig.json`.

## What AI Must Not Do
- Never hardcode API keys, database URIs, JWT secrets, or SMTP passwords in source files.
- Never bypass `checkAuth` or allow `role` assignment on public registration endpoints.
- Never fabricate test results or claim live external calls succeeded when running in fallback/preview mode.
