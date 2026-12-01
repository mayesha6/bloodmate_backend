# BloodMate Backend API

> **Every Drop Matters** — Modular TypeScript + Express + MongoDB + Redis backend for BloodMate.

## About BloodMate
- **The Problem:** During medical emergencies, families still depend on buried Facebook group posts, static spreadsheets, and manual phone calls to find matching blood donors—wasting critical hours verifying blood group, distance, and donation eligibility.
- **The Goal:** Replace scattered manual searches with a fast, privacy-first platform that connects seekers with nearby, eligible donors in seconds, tracks emergency request status end-to-end, and supports AI-assisted request creation.
- **Who It's For:** Patients' families, hospital attendants, volunteer blood coordinators, and voluntary donors.

### Links
- **Live API:** [https://bloodmate-backend.vercel.app](https://bloodmate-backend.vercel.app)
- **Health Check:** [https://bloodmate-backend.vercel.app/api/v1/health](https://bloodmate-backend.vercel.app/api/v1/health)
- **Frontend App:** [https://bloodmate-frontend.vercel.app](https://bloodmate-frontend.vercel.app)
- **Repository:** [https://github.com/mayesha6/bloodmate_backend](https://github.com/mayesha6/bloodmate_backend)

---

## Tech Stack
- **Runtime & Framework:** Node.js (`>= 20`), TypeScript, Express.js
- **Database & Cache:** MongoDB (Mongoose), Redis (with automatic in-memory fallback)
- **Auth & Security:** Passport (`passport-local`, `passport-google-oauth20`), JWT + HTTP-only cookies, `bcryptjs`, Zod validation, Redis-backed rate limiter, security headers
- **AI & Services:** Google Gemini API (with deterministic fallback parser), Cloudinary + Multer, Nodemailer SMTP + EJS email templates
- **Testing & Deployment:** Jest + Supertest, ESLint, Vercel Serverless (`vercel.json` + `api/index.ts`)

---

## Key Features
- **RBAC (`checkAuth`):** `SUPER_ADMIN`, `ADMIN`, and `USER` (unified Seeker + Donor account).
- **Auth & Redis OTP Flows:** Credentials login, Google OAuth 2.0, registration with email OTP verification, JWT access/refresh tokens, change/set password, and single-use forgot/reset password via Redis-backed OTP.
- **Donor Discovery & Privacy:** Blood group + Haversine distance filtering, 90-day donation cooldown eligibility check, neighborhood-only coordinate coarsening, and phone privacy gate until a donor accepts.
- **Emergency Blood Requests + Gemini AI:** Natural-language request extraction (`POST /api/v1/ai/parse-request` with deterministic fallback), automated suspicious-keyword flagging (`NEEDS_REVIEW`), and full status lifecycle (`OPEN → MATCHED → FULFILLED / CANCELLED`).
- **Notifications:** SMTP email alerts via Nodemailer + EJS templates (with safe preview mode fallback when SMTP credentials are omitted).
- **Media Storage:** Cloudinary + Multer (`memoryStorage`, 5MB limit) for user avatars and request attachments.
- **Full CRUD:** All modules support Zod validation and standardized filtering/pagination via `QueryBuilder`.

---

## API Overview (`/api/v1`)
| Prefix | Module / Purpose |
| --- | --- |
| `GET /api/v1/health` | Service & Redis connection status |
| `/api/v1/auth` | Login, Google OAuth 2.0, token refresh, password flows, logout |
| `/api/v1/otp` | Send & verify registration / reset OTPs |
| `/api/v1/user` | User profile, nearby donor discovery, avatar upload, admin user controls |
| `/api/v1/blood-request` | Create, list, filter, accept/reject/fulfill, admin review |
| `/api/v1/notification` | Contact donors & manage notification records |
| `/api/v1/ai` | Gemini AI natural-language blood request extraction |
| `/api/v1/admin` | Admin KPI stats & flagged request moderation |

> A Postman collection is included at [`BloodMate.postman_collection.json`](./BloodMate.postman_collection.json).

---

## Environment Variables
Copy `.env.example` to `.env` and configure:
- **Core & DB:** `NODE_ENV`, `PORT`, `DB_URL`
- **JWT & Session:** `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES`, `JWT_PASSWORD_RESET_SECRET`, `EXPRESS_SESSION_SECRET`, `BCRYPT_SALT_ROUND`
- **Super Admin Seed:** `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`
- **CORS:** `FRONTEND_URL`, `FRONTEND_LOCALHOST_URL`
- **Redis *(optional in dev — falls back to in-memory)*:** `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD`
- **Google OAuth 2.0:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **SMTP *(optional in dev — falls back to safe preview mode)*:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- **Gemini AI *(optional in dev — falls back to deterministic parser)*:** `GEMINI_API_KEY`, `GEMINI_MODEL`
- **Rules:** `OTP_EXPIRES_MINUTES`, `DONATION_COOLDOWN_DAYS`

---

## Quick Start
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```
Server runs at `http://localhost:5000`.

---

## Scripts
- `npm run dev` — Start development server (`ts-node-dev`)
- `npm run build` — Compile TypeScript and copy EJS templates to `dist/`
- `npm start` — Run compiled production server (`dist/server.js`)
- `npm run seed` — Seed Super Admin + demo donors & blood requests
- `npm run lint` — Run ESLint across `src/`
- `npm test` — Run Jest + Supertest suite (`tests/` uses [`tests/tsconfig.json`](./tests/tsconfig.json))

---

## Architecture & Diagrams

### Entity Relationship Diagram
![BloodMate ER Diagram](./backImg/erDiagram.svg)

### System Flowchart
![BloodMate System Flowchart](./backImg/flowchart.svg)

---

## Project Docs
- [`PLAN.md`](./PLAN.md) — Problem, scope, build plan, cost & sales strategy
- [`DEVLOG.md`](./DEVLOG.md) — Roadblocks & fixes during development
- [`DEPLOY.md`](./DEPLOY.md) — Local & Vercel deployment guide
- [`CLAUDE.md`](./CLAUDE.md) — Project coding rules & AI guardrails
- [`prompts/`](./prompts) — Saved AI engineering prompts used to build the backend
