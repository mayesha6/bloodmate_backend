# Prompt 02: Gemini AI Request Extractor, Privacy Gate & Eligibility

## Role
Coder & Reviewer

## Prompt
```text
Context: BloodMate emergency blood request & donor discovery modules (bloodRequest, ai, user).
Task:
1. Build POST /api/v1/ai/parse-request using Google Gemini API to extract structured fields (bloodGroup, unitsNeeded, hospitalName, area, urgency, contactPhone, patientSummary) from natural-language emergency messages, with a deterministic regex/keyword fallback when Gemini is unavailable.
2. Add automated suspicious-keyword flagging (NEEDS_REVIEW) for safety moderation.
3. Implement Haversine distance filtering, 90-day donation cooldown eligibility checks, neighborhood-only coordinate coarsening, and a phone privacy gate that hides donor phone numbers until a request is accepted.
Done when: Build, lint, and unit tests pass for both AI fallback extraction and geo/eligibility helpers.
```

## Outcome
Implemented `ai.services.ts`, `geo.ts` helpers, and privacy-aware query projection verified by `tests/aiAndGeo.test.ts` and `tests/crudModules.test.ts`.
