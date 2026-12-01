# Prompt 01: Backend Architecture & Modular CRUD

## Role
Architect & Backend Coder

## Prompt
```text
Context: BloodMate backend (Node.js, TypeScript, Express, MongoDB + Mongoose, Zod, ESLint).
Task: Design and implement clean, modular REST APIs under src/app/modules/<module>/ using:
- *.interface.ts, *.model.ts, *.constant.ts, *.validation.ts, *.services.ts, *.controller.ts, *.routes.ts
Rules:
- Follow CLAUDE.md strictly.
- Wrap every async controller with catchAsync and return responses via sendResponse.
- Validate all payloads with validateRequest(zodSchema).
- Enforce RBAC via checkAuth("SUPER_ADMIN", "ADMIN", "USER").
- Support standardized pagination, search, sorting, and filtering via QueryBuilder.
- Never expose password hashes, picturePublicId, or unaccepted donor phone numbers.
```

## Outcome
Produced 7 consistent modules (`auth`, `otp`, `user`, `bloodRequest`, `notification`, `ai`, `dashboard`) mounted under `/api/v1` with `GET /api/v1/health`.
