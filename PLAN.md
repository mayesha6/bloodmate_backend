# PLAN.md — BloodMate (Backend)

**Project Name:** BloodMate  
**Tagline:** Every Drop Matters  
**One-Line Summary:** BloodMate connects people who urgently need blood with nearby, eligible donors by blood group and location—replacing slow, scattered manual searches.

---

## 1. The Problem
When someone needs blood urgently, families still rely on posting in Facebook groups and calling personal contacts one by one to find a matching, nearby, eligible donor. Posts get buried, eligibility/cooldown is unchecked, and every failed lead wastes critical hours.

## 2. What Exists Today (and Where It Falls Short)
| Existing Option | How People Use It | Main Gap / Limitation |
|---|---|---|
| **Facebook Groups & Pages** | Post urgent requests and wait for comments | Unstructured, buried quickly, no blood-group/distance filtering or tracking |
| **Personal Networks (Calls/WhatsApp)** | Call friends and relatives one by one | Small reach, slow manual follow-up |
| **Manual Donor Lists / Spreadsheets** | Static club notebooks/sheets | Outdated availability/eligibility, no proximity matching or automated alerts |

## 3. Solution & Backend Scope
This repository (`bloodmate_backend`) powers the REST API (`/api/v1`), RBAC security, donor discovery & privacy engine, Redis OTP/auth flows, Cloudinary uploads, SMTP email alerts, and Gemini AI natural-language blood request extraction:
1. **Donor Discovery & Privacy Engine:** Blood group + Haversine radius search, 90-day donation cooldown rule, neighborhood-only coordinate coarsening, and phone privacy gate until acceptance.
2. **Emergency Request Lifecycle + Gemini AI:** `POST /api/v1/ai/parse-request` (Gemini with deterministic fallback), automated `NEEDS_REVIEW` flagging, and full lifecycle (`OPEN → MATCHED → FULFILLED / CANCELLED`).
3. **Auth, OTP & Admin Moderation:** Credentials + Google OAuth 2.0, Redis-backed OTP flows, `checkAuth` RBAC (`SUPER_ADMIN`, `ADMIN`, `USER`), and admin dashboard endpoints.

## 4. Development & AI Workflow
- **Architect:** Defines modular API contracts under `src/app/modules/<module>/`.
- **Coder:** Implements Mongoose models, Zod schemas, services, controllers, and routes.
- **Reviewer:** Checks RBAC guards, privacy leaks, secret hygiene, and ESLint rules.
- **Tester:** Writes Jest + Supertest integration/unit suites and runs `npm run seed` for demo data.
- **Writer:** Maintains `README.md`, `DEPLOY.md`, `DEVLOG.md`, and `prompts/`.

## 5. Deployment Plan & Estimated Cost
- **Demo / Dev Phase:** Vercel Serverless (`bloodmate-backend.vercel.app`), MongoDB Atlas free tier, Redis Cloud free tier, Gemini free tier → **৳0 / month**.
- **Production Phase (VPS Estimate):** Hostinger KVM 2 VPS + SMTP + `.com` domain + Gemini + backup storage ≈ **৳1,900–2,300 / month**.

## 6. Sales & Growth Plan
- Seekers and individual donors are **never charged**.
- Initial distribution via university voluntary blood clubs and nearby clinics/hospitals.
- Future B2B sustainability via verified hospital/blood-bank coordination tools and ethical healthcare CSR sponsorships.
