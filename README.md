# BloodMate Backend API

> **Every Drop Matters** — Modular TypeScript + Express + MongoDB backend for BloodMate.

## Features
- **RBAC (`checkAuth`):** `SUPER_ADMIN`, `ADMIN`, and `USER` (unified Seeker + Donor account).
- **Auth & OTP Flows:** Registration with email OTP verification, JWT access/refresh tokens, change password, forgot/reset password via OTP.
- **Donor Discovery & Privacy:** Blood group + Haversine distance filtering, 90-day donation cooldown eligibility check, neighborhood-only coordinate coarsening, and phone privacy gate until a donor accepts.
- **Emergency Blood Requests + Gemini AI:** Natural-language request extraction (Gemini API with deterministic fallback), automated suspicious-keyword flagging (`NEEDS_REVIEW`), and full status lifecycle (`OPEN → MATCHED → FULFILLED / CANCELLED`).
- **Notifications:** Hostinger SMTP email alerts via Nodemailer + EJS templates (with safe preview mode when SMTP credentials are omitted).
- **Media Storage:** Cloudinary + Multer (`memoryStorage`, 5MB limit) for user avatars and request attachments.
- **Full CRUD:** Every module (`user`, `otp`, `bloodRequest`, `notification`, `ai`, `dashboard`) supports full CRUD with Zod validation and `QueryBuilder`.

## Quick Start
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

## Scripts
- `npm run dev` — Start dev server (`ts-node-dev`)
- `npm run build` — Compile TypeScript + copy EJS templates to `dist/`
- `npm start` — Run compiled production server
- `npm run seed` — Seed Super Admin + 20 demo donors & 6 blood requests
- `npm run lint` — Run ESLint across `src/`
- `npm test` — Run Jest + Supertest suite
