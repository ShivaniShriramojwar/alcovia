# Secrets remediation report

Audit date: 2026-12-16 (Asia/Kolkata)

Scope: read-only inspection of environment files, ignore rules, Docker configuration, environment access, production defaults and logging. No application code or environment file was modified. Secret values are intentionally omitted.

## Executive summary

`backend/.env` exists and is ignored by `backend/.gitignore`. However, Git tracking status cannot be verified because no `.git` directory exists at the workspace root, `backend/`, or `frontend/`. The file contains local-development configuration and secret-shaped values; the audit cannot determine whether any values are real credentials. Production separation and deployment secret management are not represented in the repository. Backend configuration has unsafe fallback defaults for Razorpay secrets, and frontend environment handling is correctly limited to a public API base URL.

## Findings

### CRITICAL

| Finding | Evidence | Risk | Required action | Priority |
|---|---|---|---|---|
| Secret exposure status is unverifiable | No Git metadata exists in the workspace. `backend/.gitignore` ignores `.env`, but tracking cannot be checked. | A previously committed secret may remain in repository history even if currently ignored. | Check the real remote repository and history outside this workspace; if exposed, rotate JWT, database, Redis, Razorpay and bootstrap credentials, then purge history according to repository policy. | P0 |
| Production secret separation is undocumented | Only local `.env`/`.env.example` files and Docker Compose services were found; no production secret store, CI environment or deployment manifest was found. | Production may accidentally use local credentials or secrets in images/commands. | Use a managed secret store or protected CI/CD variables; inject secrets at runtime and prohibit secret files in images and artifacts. | P0 |

### HIGH

| Finding | Evidence | Risk | Required action | Priority |
|---|---|---|---|---|
| Unsafe provider defaults | `backend/src/config/env.ts` supplies default values for `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`. | A production deployment that omits these variables can start with predictable provider secrets. | Require these variables in production; reject known placeholder/default values and keep defaults only for explicit test/development mode. | P1 |
| Secret-shaped local values cannot be classified | `backend/.env` contains JWT secrets, MongoDB/Redis URLs and Razorpay secrets, but values were not displayed by policy. | It is unknown whether credentials are placeholders, personal development credentials or live secrets. | Owner must classify them out-of-band. Rotate any value ever used outside local development. Never paste values into tickets or reports. | P1 |
| Bootstrap password support | `ADMIN_BOOTSTRAP_PASSWORD` is accepted by `backend/src/config/env.ts` and documented in `.env.example`. | A long-lived bootstrap password can become an administrative backdoor if retained after setup. | Use a one-time secret, run bootstrap only in a controlled job, rotate/remove it immediately, and audit the created administrator. | P1 |
| Frontend public environment boundary needs CI enforcement | `frontend/.env.example` contains only `VITE_API_BASE_URL`; Vite variables are client-visible by design. | Future `VITE_*` additions could accidentally expose credentials. | Add CI policy forbidding secret-like names under `VITE_*` and document that only public configuration belongs there. | P1 |

### MEDIUM

| Finding | Evidence | Risk | Required action | Priority |
|---|---|---|---|---|
| Ignore coverage is local-only | `frontend/.gitignore` ignores `*.local` but not a literal `.env`; `backend/.gitignore` ignores `.env` but not all possible environment filename variants. | A future `.env.production`, `.env.test` or similarly named file could be committed accidentally. | Add explicit patterns for `.env`, `.env.*`, retain `.env.example` exceptions, and apply the same policy to all repository roots. | P2 |
| No secret scanning was found | No CI configuration or scanning workflow was present in the inspected workspace. | Accidental commits may pass review. | Add secret scanning (for example, provider-approved Git scanning plus a pre-commit/CI scanner), baseline existing findings, and fail builds on new high-confidence secrets. | P2 |
| Docker secret injection is undocumented | `backend/docker-compose.yml` defines MongoDB and Redis services but no production `env_file`, secret store or API/worker deployment. | Operators may pass secrets through shell history, images or committed Compose overrides. | Document local-only Compose usage and production runtime injection; never bake `.env` into images. | P2 |
| Environment validation does not encode production policy | `backend/src/config/env.ts` validates shape and length but not placeholder detection, secure cookie/HTTPS requirements or production-specific required provider values. | Misconfiguration can pass startup validation. | Add production-only assertions for non-placeholder secrets, allowed CORS origins, secure cookies and real provider credentials. | P2 |

### LOW

| Finding | Evidence | Risk | Required action | Priority |
|---|---|---|---|---|
| Example file comments include bootstrap fields | `backend/.env.example` documents administrator bootstrap variables. | Users may leave bootstrap credentials configured longer than necessary. | Add a prominent one-time-use warning and operational cleanup step. | P3 |

## Verification details

- `backend/.env` exists.
- `backend/.env` is ignored by `backend/.gitignore`.
- `frontend/.env` was not found.
- `frontend/.env.example` contains only the API base URL key.
- `backend/.env.example` contains configuration keys and placeholder-style documentation; values were not printed.
- No Dockerfile or deployment environment injection configuration was found in the inspected project paths; local MongoDB/Redis Compose configuration does not establish production secret management.
- Backend environment access is centralized in `backend/src/config/env.ts`; test files set `process.env` directly with test-only values.
- Logger redaction in `backend/src/shared/logger/logger.ts` covers authorization, cookies, password/token fields and JWT secret field names. No log search was performed against live production output.
- No Git metadata exists in the workspace, so current or historical tracking status cannot be verified.

## Required remediation order

1. Verify the actual remote Git history and rotate any potentially exposed credential.
2. Add repository-wide ignore rules and secret scanning in the real repository/CI.
3. Make production provider/JWT/database/Redis secrets mandatory and reject placeholders.
4. Establish runtime secret injection and prohibit `.env` files in images/artifacts.
5. Treat administrator bootstrap credentials as one-time secrets and remove them after use.

No changes should be implemented until the repository owner approves the remediation plan and confirms the real Git/hosting context.
