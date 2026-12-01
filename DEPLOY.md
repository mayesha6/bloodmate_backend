# DEPLOY.md — BloodMate Backend Deployment Guide

## 1. Local Development

### Prerequisites
- Node.js `>= 20.0.0`, npm `>= 10.0.0`
- MongoDB Atlas URI
- Redis URI *(optional in dev — falls back to in-memory store)*

### Setup & Run
Copy `.env.example` to `.env` and configure:
- `DB_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_PASSWORD_RESET_SECRET`, `EXPRESS_SESSION_SECRET`
- `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`
- `FRONTEND_URL=http://localhost:3000`, `FRONTEND_LOCALHOST_URL=http://localhost:3000`
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.8-flash`

Commands:
```bash
npm install
npm run seed
npm run dev       # Port 5000
```

---

## 2. Vercel Serverless Deployment

1. Import `https://github.com/mayesha6/bloodmate_backend` into Vercel (Root Directory: `.`).
2. Add all required environment variables from `.env.example` in Vercel Project Settings:
   - `NODE_ENV=production`
   - `FRONTEND_URL=https://bloodmate-frontend.vercel.app`
   - `GOOGLE_CALLBACK_URL=https://bloodmate-backend.vercel.app/api/v1/auth/google/callback`
3. In **MongoDB Atlas → Network Access**, allow `0.0.0.0/0` so Vercel Serverless Functions can connect.
4. `vercel.json` routes all requests to `api/index.ts` and bundles `src/app/utils/templates/**`.
5. In Google Cloud Console → OAuth 2.0 Client, register `https://bloodmate-backend.vercel.app/api/v1/auth/google/callback` as an authorized redirect URI.

---

## 3. Health Check & Monitoring
- `GET /api/v1/health` (live: `https://bloodmate-backend.vercel.app/api/v1/health`) returns HTTP `200` JSON with service and Redis status.
