# Secret scanning results

Run date: 2026-12-16 (Asia/Kolkata)

## Tool and configuration

- Gitleaks version: **8.30.1** (verified).
- `.gitleaks.toml` loaded successfully by the scan.
- No baseline was created and Git was not initialized.

## Rule changes

- `alcovia-jwt-secret` and `alcovia-payment-secret` now require assignment syntax (`=`) and a value, preventing matches on Zod/object schema declarations that use `:`.
- `.env.example` and `.env.*.example` are narrowly allowlisted as template files. Actual `.env` files remain excluded; tests remain in scan scope.
- No global rule was disabled and no tests directory was excluded.

## Final project scan

Command: `gitleaks dir . --config .gitleaks.toml --report-format json --report-path /tmp/alcovia-gitleaks-final.json --redact`

- Exit status: **1** (findings present).
- Total findings: **8**.
- All eight are synthetic test credentials in backend integration-test fixtures; no confirmed production credential was identified.
- Rule counts: `alcovia-jwt-secret` — 6; `alcovia-payment-secret` — 2.
- Classification: synthetic test credentials (8); confirmed genuine credentials (0); safe placeholders (0); schema false positives (0); needs manual investigation (0).

Finding locations (values intentionally omitted):

| File | Lines | Rule | Classification |
| --- | --- | --- | --- |
| `backend/tests/management.integration.test.mjs` | 12–13 | `alcovia-jwt-secret` | Synthetic test credential |
| `backend/tests/payments-onboarding.integration.test.mjs` | 11–12 | `alcovia-jwt-secret` | Synthetic test credential |
| `backend/tests/payments-onboarding.integration.test.mjs` | 13–14 | `alcovia-payment-secret` | Synthetic test credential |
| `backend/tests/auth.integration.test.mjs` | 13–14 | `alcovia-jwt-secret` | Synthetic test credential |

These fixtures remain intentionally detectable and were not changed.

## External synthetic-fixture verification

Temporary fixtures were created outside the project and removed after testing.

- Assignment-form JWT and payment credentials: detected; exit status 1.
- Exact `.env.example` safe placeholders: not detected; exit status 0.
- Zod/schema declarations using `:`: not detected; exit status 0.
- Scanner output was redacted; no secret value is included here.

## Duplicate environment configuration audit

- `backend/src/config/env.ts` is the active runtime module, imported by server, app, queues, middleware, authentication, payments and scripts.
- `backend/tsconfig.json` includes only `src/**/*.ts`, with `rootDir: ./src` and `outDir: ./dist`; the build emits `backend/dist/config/env.js`.
- `backend/tests/env.validation.test.mjs` imports the compiled `dist/config/env.js`.
- `backend/config/env.ts` is outside the TypeScript include and has no runtime imports or script references found by repository search. It is a legacy duplicate; it was not deleted in this scanning remediation.

## Regression verification

- `npm run typecheck` (backend): passed.
- `npm run build` (backend): passed.
- `npm test` (backend): passed; all reported subtests succeeded.

No `.env` file, authentication/payment business logic, provider, Docker configuration or unrelated module was modified.
