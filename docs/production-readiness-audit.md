# Alcovia production-readiness audit

Audit date: 2026-12-16 (Asia/Kolkata)

Scope: read-only review of the frontend, backend, Docker/environment configuration, API registration, authentication/RBAC, MongoDB/Redis/BullMQ infrastructure, providers, logging and current integration paths. No application code was changed for this audit.

## Executive summary

The core modules are present and compile, with centralized authentication, authorization, validation, structured logging, MongoDB/Redis connection handling, BullMQ workers, notification outbox recovery, payment verification boundaries, and frontend token refresh infrastructure. The application is not production-ready yet because production provider adapters are still mocked, demo data remains mounted in the application, deployment/CI/backup/observability assets are incomplete, and several cross-module workflows lack end-to-end proof.

## Findings

### CRITICAL

| Area | Exact file | Problem | Business impact | Recommended fix | Priority |
|---|---|---|---|---|---|
| Secrets | `backend/.env` | A runtime `.env` exists in the repository workspace. Even if ignored locally, its tracking status and secret rotation are not proven. | Possible credential disclosure and unsafe deployment configuration. | Confirm it is ignored and untracked, rotate any real secrets, inject secrets through deployment secret management, and fail CI if `.env` is committed. | P0 |
| Providers | `backend/src/modules/notifications/providers/email.provider.ts`, `sms.provider.ts`, `whatsapp.provider.ts` | Production exports point to mock providers. | Notifications can be accepted by a fake adapter and never reach users. | Implement/configure real provider adapters, callback verification, delivery-status mapping and environment validation before production. | P0 |
| Payments | Payment provider adapter files and payment UI | Razorpay is explicitly simulated; frontend warns that order creation is simulated. | Revenue and access decisions cannot be trusted in production. | Configure real Razorpay order/signature/webhook handling, verify signatures server-side, persist webhook idempotency and test replay/failure cases. | P0 |
| Deployment | Repository root/backend | No CI/CD, Nginx/HTTPS configuration, production container for the API/worker, backup job or infrastructure monitoring was found. | No repeatable secure production deployment or recovery process. | Add deployment manifests, TLS termination, separate API/worker processes, secret injection, backups/restore drills and monitoring. | P0 |

### HIGH

| Area | Exact file | Problem | Business impact | Recommended fix | Priority |
|---|---|---|---|---|---|
| Demo data | `frontend/src/App.tsx`, `frontend/src/store/demo-store.tsx`, `frontend/src/features/students/data/*`, `frontend/src/features/pipeline/data/*`, `frontend/src/features/settings/pages/SimulationClockPage.tsx` | Demo store is mounted globally and mock data/modules remain in the production bundle; simulation settings still use browser state. | Users can see or mutate non-authoritative data and operators may mistake simulations for production state. | Remove demo provider/data from production routes or gate it behind an explicit development build flag; remove mock imports from all reachable pages. | P1 |
| Dashboard | `frontend/src/features/dashboard/pages/DashboardPage.tsx` | Dashboard composes several requests and currently uses a fixed client limit of 100 students; CRO workload, notification state and some requested metrics have no consolidated contract. | Counts can be incomplete for larger tenants and dashboards can show partial operational truth. | Add server aggregation or explicit pagination/aggregation contracts and display scope/last-updated state. | P1 |
| Pipeline | `frontend/src/features/pipeline/pages/PipelinePage.tsx` | Pipeline requests at most 100 students and does not expose server pagination controls. | Students beyond the first page disappear from operational workflows. | Add page controls and preserve backend search/filter semantics. | P1 |
| Engagement | `backend/src/modules/engagement/engagement.controller.ts`, `engagement.service.ts` | Dashboard/trend responses are role-scoped, but frontend role-specific dashboards and trend visualizations are incomplete; study-log cache invalidation is broad/partial. | Operators may miss assigned/child activity or see stale summaries. | Add role-specific views, explicit keyed revalidation and API contract tests for each role. | P1 |
| Questions | `backend/src/modules/questions/question.routes.ts`, frontend Questions page | Session discovery/listing is absent; historical browsing is not available. | Resume/history workflows cannot enumerate prior sessions. | Add a secure paginated session-list endpoint scoped through `assertCanAccessStudent`, then integrate it. | P1 |
| Notifications | `backend/src/modules/notifications/providers/*`, notification service/worker | Mock adapters and provider acceptance are not delivery confirmation; real callback configuration is absent. | Failed delivery or spoofed callbacks may be misrepresented. | Configure real adapters, authenticate callbacks, distinguish accepted/sent/delivered and test fallback/idempotency. | P1 |
| Tests | `backend/tests/*.test.mjs`, frontend | Existing backend regression tests cover core middleware/auth/RBAC and selected services, but no complete four-role end-to-end workflow suite or frontend test suite was found. | Cross-module regressions can ship undetected. | Add contract/integration tests for the full lifecycle and role matrix; add frontend component/API tests. | P1 |

### MEDIUM

| Area | Exact file | Problem | Business impact | Recommended fix | Priority |
|---|---|---|---|---|---|
| API contracts | `backend/src/modules/*/controller.ts` | Several endpoints return raw Mongoose documents with inconsistent envelope details; pagination conventions differ by module. | Frontend clients require feature-specific assumptions and contract drift is easy. | Publish versioned OpenAPI/contract schemas and normalize pagination/DTO serialization. | P2 |
| Database | `backend/src/modules/*/*.model.ts` | Some indexes exist, but no production index review/explain-plan or migration process was found. | Large datasets may cause slow scans and queue/outbox queries may degrade. | Add migration/index verification and run explain plans for list, assignment, outbox and engagement queries. | P2 |
| Redis/BullMQ | `backend/src/queues/*.ts` | Retry/backoff/concurrency and graceful close exist, but no operational Redis persistence/alerting, dead-letter process or queue dashboard was found. | Poison jobs and Redis outages may be hard to detect or recover operationally. | Add queue metrics, failed-job retention/replay policy, Redis persistence/alerts and worker liveness monitoring. | P2 |
| Logging | `backend/src/shared/logger/logger.ts`, middleware | Structured logging/redaction exists, but centralized log shipping, metrics and alert rules are not present in the repository. | Incidents may lack searchable history and actionable alerts. | Integrate log/metric export, request/error SLOs and provider/queue alerts. | P2 |
| Frontend performance | Vite build output | Production build emits a chunk above 500 kB. | Slower first load on constrained devices. | Route-level code splitting and bundle analysis; keep business modules lazy-loaded. | P2 |
| Frontend errors | `frontend/src/lib/api/interceptors.ts`, feature pages | Refresh behavior exists, but many pages use inline error rendering and there is no common error boundary/telemetry layer. | Unexpected render failures can blank a route without diagnostics. | Add route error boundaries and centralized client telemetry. | P2 |
| Authorization UX | `frontend/src/app/router.tsx` and feature pages | Frontend guards are present, but some shared pages are reachable before backend data clarifies permissions. | Confusing navigation and avoidable unauthorized requests. | Keep backend authoritative and align navigation visibility with the same role/resource policy matrix. | P2 |

### LOW

| Area | Exact file | Problem | Business impact | Recommended fix | Priority |
|---|---|---|---|---|---|
| Repository hygiene | `backend/.DS_Store`, `backend/dist/`, `.gitkeep` architecture folders | Generated artifacts and OS files are present alongside source; legacy architecture placeholders remain. | No direct business failure, but increases review/deployment noise. | Ignore/remove generated artifacts from source control and document build output policy. | P3 |
| Documentation | `backend/docs/*` and frontend | Module docs exist, but no single deployment runbook, incident playbook or provider configuration checklist was found. | On-call and release operations depend on tribal knowledge. | Add production runbook, rollback, backup restore and provider callback setup docs. | P3 |

## End-to-end workflow audit

| Workflow | Observed state | Broken connection / verification gap |
|---|---|---|
| Admin creates student | Student API and UI integration exist. | Requires integration test proving user/profile creation and role scope together. |
| Payment order | Payment UI/API exists. | Provider is simulated; production order creation is not verified. |
| Payment verification | Backend verification boundary exists. | Real signature/webhook replay and idempotency need production adapter tests. |
| Onboarding initiation | Onboarding module and frontend integration exist. | Full payment-to-onboarding event chain needs an end-to-end test. |
| Parent invitation/form | Parent/guardian APIs exist. | Invitation delivery and form completion lifecycle need a complete test with notification provider. |
| Student activation | Auth/student modules exist. | Activation event and authorization transitions need workflow proof. |
| Adaptive questions | Question bank, flow, session and answer APIs exist. | No session discovery endpoint; full question-to-engagement event test is missing. |
| Study activity | Engagement study-log endpoint and event tracking exist. | Backend duration is authoritative; role-specific history and cache behavior need tests. |
| Inactivity detection | BullMQ engagement scan and event emission exist. | Operational recovery/alerting and complete automation consumer test are missing. |
| Automation | Definitions, lifecycle, executions and simulation exist. | Provider delivery and end-to-end trigger-to-notification proof are incomplete. |
| Notification delivery | Outbox/queue/workers/retry paths exist. | Providers are mocks; delivery callbacks and production secrets are absent. |
| CRO intervention | CRO assignment and scoped student APIs exist. | Full inactivity-to-CRO-notification workflow requires integration coverage. |

## Role/security audit

Backend has centralized authentication, role authorization and relationship checks in student-scoped services. Payment, notification, question and engagement routes should be exercised with all four roles in automated tests. Frontend guards improve UX but must not be treated as security boundaries.

Verified risks/gaps to address:

- CRO and parent dashboards need explicit coverage proving only assigned/related students are returned.
- Student and parent access to payment, notification, question and engagement records needs a complete negative-test matrix.
- Automation configuration is ADMIN-only, while execution visibility is role-scoped; this distinction should be contract-tested.
- Webhook/public routes require separate signature and rate-limit tests.

## Backend production review

Positive controls observed: Mongoose connection events and graceful disconnect, Redis readiness/error events and graceful quit, request IDs, Pino redaction, Helmet/CORS/rate limiting, Zod validation, custom errors, JWT refresh rotation, bcrypt, BullMQ retries/concurrency and worker shutdown, notification outbox recovery, and idempotency keys in several domain paths.

Open production controls: real provider configuration, queue/dead-letter operations, metrics/alerts, backup/restore, migration/index process, CI/CD, TLS/proxy deployment and complete workflow test coverage.

## Frontend production review

Positive controls observed: shared Axios client, refresh-token interceptor, SWR feature hooks, role guards, API error normalization, loading/error/empty states across many integrated pages, and Asia/Kolkata formatting in engagement/onboarding views.

Open issues: demo provider/store and mock data remain reachable, dashboard/pipeline fixed limits, incomplete role-specific dashboard surfaces, missing global error boundary/telemetry, and large Vite chunk warning.

## Provider and deployment checklist

- Razorpay: configure real key/webhook secrets, signature verification, webhook endpoint authentication, replay/idempotency storage and failure reconciliation.
- Email/SMS/WhatsApp: replace mock exports, configure credentials/sender IDs/templates, callback verification, provider status mapping, throttling and fallback policy.
- MongoDB: production URI/TLS/authentication, replica/backup policy, indexes verified with explain plans, restore drills.
- Redis: authenticated/TLS deployment, persistence, memory policy, alerts and HA appropriate to BullMQ guarantees.
- API/workers: separate process/container scaling, readiness/liveness checks, graceful termination and queue drain policy.
- Edge/HTTPS: reverse proxy, TLS, secure cookie settings, strict CORS and rate limits.
- CI/CD: typecheck/build/tests, secret scanning, migration/index step, staged deploy and rollback.

## Verification status

This audit was read-only. No end-to-end role matrix, provider test, deployment test, restore test or production smoke test was executed during this audit, so none are reported as passed. Existing repository tests and build checks should be rerun as part of the prioritized remediation plan.

## Recommended remediation order

1. Remove/segregate demo data and verify secrets are not tracked.
2. Replace/mock-gate notification and payment providers with real, verified adapters.
3. Add CI/CD, TLS/proxy, backups, restore drills, monitoring and queue operations.
4. Add complete backend role/workflow integration tests.
5. Add missing session discovery and normalize dashboard/pipeline pagination.
6. Complete role-specific dashboards, frontend error boundaries and performance optimization.
