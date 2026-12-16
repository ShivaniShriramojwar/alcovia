# Alcovia frontend–backend integration audit

Audit date: 16 December 2026
Scope: `frontend/` and actual routes mounted below backend `/api/v1`
Audit constraint: no application code or business logic was changed.

## Executive summary

The backend exposes all twelve feature routers, but the frontend is currently a browser-only demonstration. Every functional page reads mock arrays, local React state, or `DemoStoreProvider`; none calls the backend. Despite the intended stack, the frontend package does **not currently install or use Axios, SWR, Zustand, React Hook Form, or Zod**. There is no API client, authentication state, login implementation, protected route, refresh flow, error adapter, or role-aware navigation.

The strongest contract alignment is the five-value onboarding stage enum and the three adaptive question types. Most entity shapes differ because frontend records are presentation-ready and denormalized (`id`, `name`, embedded CRO/student names), while backend responses are raw Mongoose-shaped resources (`_id`, separate `firstName`/`lastName`, referenced IDs). Integration should therefore use feature-specific DTO adapters rather than changing UI components or backend models.

Overall classification:

- **READY:** health endpoint and onboarding-stage enum only; neither represents an integrated page.
- **MISMATCH:** students, student details, payments, trials, notifications, questions, engagement, onboarding forms.
- **MISSING FRONTEND:** all backend-backed features, including authentication, users, parents, CROs, automation definitions/executions, question sessions, and engagement APIs.
- **MISSING BACKEND:** consolidated dashboard/pipeline read models, mentor-session data, frontend-style attention feed, notification presentation content, and a persisted global simulation clock/settings resource.
- **NEEDS DESIGN:** dashboard aggregation, pipeline automation ownership, parent/student login UX, notification recipient display/privacy, and whether demo simulation remains a separate development tool.

## Frontend inventory

### Routes and pages

| Route | Page | Current data source | State/actions | Access today |
|---|---|---|---|---|
| `/login` | `PagePlaceholder` | None | None | Public placeholder |
| `/parent/onboarding/:token` | `PagePlaceholder` | None | None | Public placeholder |
| `/student/onboarding` | `StudentOnboardingPage` | `DemoStoreProvider.questions` | Local answers/completion | Public; no identity check |
| `/dashboard` | `DashboardPage` | students mock + demo notifications/engagement | Derived counts | Unprotected |
| `/students` | `StudentsPage` | students mock | Local search/filter/page | Unprotected |
| `/students/:studentId` | `StudentDetailsPage` | students/details mocks | Local automation and resend simulations | Unprotected |
| `/payments` | `PaymentsTrialsPage` | payment/trial/student mocks | Local trial creation | Unprotected |
| `/pipeline` | `PipelinePage` | pipeline/attention mocks | Local automation toggle | Unprotected |
| `/notifications` | `NotificationsPage` | demo store notification mock | Local retry simulation | Unprotected |
| `/settings/automation` | `AutomationSettingsPage` | demo store | Browser-persisted settings | Unprotected |
| `/settings/simulation` | `SimulationClockPage` | demo store | Advances/reset browser clock | Unprotected |
| `/questions` | `QuestionsPage` | demo store | Browser-only CRUD/preview | Unprotected |
| `/engagement` | `EngagementPage` | demo store | Derived counts | Unprotected |

All administrative routes are nested beneath `AdminLayout`, but that layout is visual only; it does not authenticate or authorize.

### Components

- Layout: `AdminLayout`, `Header`, `Sidebar`, static `navigationGroups`.
- Dashboard: `StatCard` exists, while the current page mostly composes generic cards directly.
- Students: `StudentSearch`, `StudentFilters`, `StudentStatusBadge`, `StudentTable`.
- Pipeline: `PipelineSummaryCards`, `PipelineStageBadge`, `PipelineTable`, `NeedsAttention`.
- Payments/trials: summary cards, payment/trial tables and status badges, `GrantTrialDialog`.
- Notifications: summary cards, table, status badge, details dialog.
- Shared UI: badge, button, card, dialog, input, select and table.
- Questions, onboarding, settings and engagement are page-local implementations without feature services/hooks.

### Types and mock data

| Feature | Types | Mock/demo source |
|---|---|---|
| Dashboard | `dashboard.types.ts` | `dashboard.mock.ts`, students mock, demo store |
| Students | `student.types.ts` | `students.mock.ts`, `studentDetails.mock.ts` |
| Pipeline | `pipeline.types.ts` | `pipeline.mock.ts`, `attention.mock.ts` |
| Payments/trials | `payment.types.ts` | `payments.mock.ts` |
| Notifications | `notification.types.ts` | `notifications.mock.ts`, demo store |
| Automation/settings | `AutomationSettings` in `demo-store.tsx` | defaults and localStorage |
| Questions | `DemoQuestion` in `demo-store.tsx` | defaults and localStorage |
| Engagement | `EngagementRecord` in `demo-store.tsx` | defaults and localStorage |
| Parent onboarding | No feature types | Placeholder only |
| Student onboarding | Reuses `DemoQuestion` | demo store |
| Users/parents/CROs | No frontend feature/types | None |

### Integration infrastructure audit

- API calls: none; no `fetch`, Axios instance, or mock API abstraction.
- Store: React context named `DemoStoreProvider`, not Zustand.
- SWR: no dependency and no hooks.
- Axios: no dependency or configuration.
- Forms: plain controlled React forms; no React Hook Form.
- Validation: no frontend Zod dependency or schemas.
- Authentication: no auth provider/store, token handling, refresh handling, or sign-out implementation.
- Authorization: navigation and routes are not role-filtered.
- Persistence: demo state is stored in `localStorage` under `alcovia-demo-state-v1`.

## Backend API conventions

- Base path: `/api/v1`.
- Standard success: `{ success: true, data: ... }`; `204` endpoints have no body.
- Standard error: `{ success: false, error: { code, message, details? }, requestId }`.
- Validation details contain `{ path, message, code }`.
- Authentication: `Authorization: Bearer <accessToken>`.
- Refresh token: rotated HttpOnly cookie scoped to `/api/v1/auth`; frontend requests must use credentials.
- CORS: configured allow-list with credentials enabled.
- General rate limiting applies below `/api/v1`; login/refresh also use the stricter auth limiter.
- Roles: `ADMIN`, `CRO`, `PARENT`, `STUDENT`.

Pagination is not globally uniform:

- Students: `data.students` plus `data.pagination`.
- Users: `data.users` plus pagination from the service.
- Notifications: `data.notifications` plus `data.pagination`.
- Engagement activities: `data.activities` plus `data.pagination`.
- Questions: controller returns repository `{ items, total }`, not the frontend-standard `questions/pagination` shape.
- Payments, trials, onboarding, CROs and parents are currently unpaginated.

## Complete mounted backend API inventory

Legend: `Public`, `Auth` (any authenticated role), or explicit roles. Resource-level policies may further narrow authenticated access.

### System and authentication

| Method/path | Request | Response data | Access |
|---|---|---|---|
| `GET /health` | — | top-level `status`, `services`, uptime, timestamp | Public |
| `POST /auth/login` | `{email,password}` | `{accessToken,user}` + refresh cookie | Public/rate-limited |
| `POST /auth/refresh` | refresh cookie | `{accessToken,user}` + rotated cookie | Public/rate-limited |
| `POST /auth/logout` | refresh cookie optional | `204` | Public |
| `GET /auth/me` | — | `{user}` | Auth |
| `DELETE /auth/sessions` | — | `204` | Auth |
| `DELETE /auth/sessions/:sessionId` | — | `204` | Auth, own session |

### Users, students, parents and CROs

| Method/path | Request/query | Response data | Access |
|---|---|---|---|
| `GET /users` | page, limit, role, search | users + pagination | ADMIN |
| `GET /users/:userId` | — | `{user}` | ADMIN |
| `PATCH /users/:userId` | `{name?,email?}` | `{user}` | ADMIN |
| `PATCH /users/:userId/active` | `{isActive}` | `{user}` | ADMIN |
| `PATCH /users/:userId/role` | `{role}` | `{user}` | ADMIN |
| `GET /students` or `/students/search` | search, stage, page, limit, sort | `{students,pagination}` | Auth, scoped by role |
| `POST /students` | names, optional contact/user/stage | `{student}` | ADMIN |
| `GET /students/:studentId` or `/details` | — | `{student}` | Auth, resource policy |
| `PATCH /students/:studentId` | mutable student fields | `{student}` | ADMIN |
| `GET /students/:studentId/parents` | — | `{parents}` | Auth, resource policy |
| `GET /students/:studentId/cro` | — | `{cro}` | Auth, resource policy |
| `PUT /students/:studentId/cro` | `{croId}` | `{student}` | ADMIN |
| `GET /students/:studentId/notifications` | page, limit | notifications + pagination | Auth, resource policy |
| `POST /parents` | profile fields | `{parent}` | ADMIN |
| `GET /parents/:parentId` | — | `{parent}` | Auth, resource policy |
| `PATCH /parents/:parentId` | profile fields | `{parent}` | Auth, resource policy |
| `GET /parents/:parentId/children` | — | `{students}` | Auth, resource policy |
| `POST /parents/:parentId/students/:studentId` | relationship, isPrimary | `{guardian}` | ADMIN |
| `DELETE /parents/:parentId/students/:studentId` | — | `204` | ADMIN |
| `GET /cros` | — | `{cros}` | ADMIN |
| `POST /cros` | name, email, password, employeeCode | `{cro}` | ADMIN |
| `GET /cros/workload` | — | `{workload}` | ADMIN |
| `GET /cros/:croId` | — | `{cro}` | Auth, service-scoped |
| `PATCH /cros/:croId` | `{employeeCode?}` | `{cro}` | ADMIN |
| `PATCH /cros/:croId/active` | `{isActive}` | `{cro}` | ADMIN |
| `GET /cros/:croId/students` | — | `{students}` | Auth, service-scoped |
| `PUT /cros/:croId/students/:studentId` | — | `{student}` | ADMIN |

### Payments, trials and onboarding

| Method/path | Request/query | Response data | Access |
|---|---|---|---|
| `POST /payments/webhooks/razorpay` | signed provider payload | `{duplicate}` | Public webhook/signature required |
| `GET /payments` | — | `{payments}` | ADMIN, CRO (scoped) |
| `POST /payments` | studentId, amount, INR, method, idempotencyKey | `{payment}` | ADMIN |
| `GET /payments/students/:studentId` | — | `{payments}` | Auth, resource policy |
| `GET /payments/:paymentId` | — | `{payment}` | Auth, resource policy |
| `POST /payments/:paymentId/verify` | providerPaymentId, signature | `{payment}` | ADMIN |
| `PATCH /payments/:paymentId/status` | non-success status, reason | `{payment}` | ADMIN |
| `POST /payments/:paymentId/refund` | reason | `{payment}` | ADMIN |
| `GET /trials` | — | `{trials}` | ADMIN |
| `POST /trials` | student/parent/CRO/duration | `{trial}` | ADMIN |
| `GET /trials/:trialId` | — | `{trial}` | ADMIN |
| `POST /trials/:trialId/activate` | — | `{trial}` | ADMIN |
| `POST /trials/:trialId/extend` | `{days}` | `{trial}` | ADMIN |
| `POST /trials/:trialId/cancel` | `{reason}` | `{trial}` | ADMIN |
| `GET /onboarding/parent/:token` | — | studentId, expiresAt | Public token route |
| `POST /onboarding/parent/:token/submit` | parent identity/contact/relationship | parentId, studentId | Public token route |
| `GET /onboarding` | — | `{onboarding}` | ADMIN |
| `POST /onboarding/students/:studentId/parent-links` | expiresInHours | token, expiresAt | ADMIN, CRO |
| `GET /onboarding/:onboardingId` | — | `{onboarding}` | Auth, resource policy |
| `POST /onboarding/:onboardingId/transition` | stage, reason, manual | `{onboarding}` | ADMIN |

### Notifications and automation

| Method/path | Request/query | Response data | Access |
|---|---|---|---|
| `GET /notifications` | status, channel, dates, page, limit | notifications + pagination | Auth, role-scoped |
| `GET /notifications/:notificationId` | — | `{notification}` | Auth, student resource policy |
| `GET /notifications/:notificationId/attempts` | — | `{attempts}` | Auth, student resource policy |
| `POST /notifications/:notificationId/retry` | — | `{notification}`, HTTP 202 | ADMIN/CRO enforced in service |
| `GET /automations` | — | `{automations}` | ADMIN, CRO |
| `POST /automations` | typed definition/rules/actions/schedule | `{automation}` | ADMIN |
| `GET /automations/:id` | — | `{automation}` | ADMIN, CRO |
| `PATCH /automations/:id` | partial definition | `{automation}` | ADMIN |
| `POST /automations/:id/{activate|pause|resume|cancel}` | — | `{automation}` | ADMIN |
| `GET /automations/:id/executions` | — | `{executions}` | ADMIN; CRO assigned-student scoped |
| `POST /automations/:id/simulate` | studentId, time, data | simulation preview | ADMIN |

### Questions and engagement

| Method/path | Request/query | Response data | Access |
|---|---|---|---|
| `GET /questions` | search/category/status/page/limit | `{items,total}` | ADMIN, CRO |
| `POST /questions` | question definition | `{question}` | ADMIN |
| `GET /questions/:id` | — | `{question}` | ADMIN, CRO |
| `PATCH /questions/:id` | partial definition | `{question}` | ADMIN |
| `DELETE /questions/:id` | — | archived `{question}` | ADMIN |
| `POST /questions/flows` | flow definition | `{flow}` | ADMIN |
| `GET /questions/flows/:id` | — | `{flow}` | ADMIN, CRO |
| `PATCH /questions/flows/:id` | partial draft | `{flow}` | ADMIN |
| `POST /questions/flows/:id/publish` | — | `{flow}` | ADMIN |
| `GET /questions/flows/:id/stats` | — | started/completed | ADMIN |
| `POST /questions/sessions` | studentId, flowKey | `{session}` | Auth, student policy |
| `GET /questions/sessions/:id/current` | — | `{session,question}` | Auth, student policy |
| `POST /questions/sessions/:id/answers` | `{answer}` | `{session}` | Auth, student policy |
| `POST /questions/sessions/:id/skip` | — | `{session}` | Auth, student policy |
| `GET /questions/sessions/:id/responses` | — | `{responses}` | Auth, student policy |
| `GET /engagement/dashboard` | — | dashboard metrics | Auth, role-scoped |
| `GET /engagement/students/:studentId` | period daily/weekly/monthly | student metrics/trend | Auth, student policy |
| `GET /engagement/students/:studentId/activities` | dates/type/page/limit | activities + pagination | Auth, student policy |
| `GET /engagement/students/:studentId/study-logs` | dates/page/limit | completed study activities + pagination | Auth, student policy |
| `POST /engagement/study-logs` | timestamps, student, optional session, idempotency | activity/duplicate result | Auth, student policy |
| `GET /engagement/inactive-students` | — | `{students}` inactivity-state records | Auth, role-scoped |
| `GET /engagement/trends` | — | `{trends}` daily summary records | Auth, role-scoped |

## Feature-wise contract mapping and gaps

### Authentication and navigation — MISSING FRONTEND

- Frontend route/page: `/login`, placeholder.
- Backend: login, refresh, logout, current-user and session revocation APIs are ready.
- Mismatch: no login form, auth types/store, credentials-enabled client, access-token policy, refresh interceptor, route guard, role guard, or role-filtered navigation.
- Required decision: keep access token in memory (recommended) and use the HttpOnly refresh cookie to restore sessions. Do not place either token in localStorage.

### Dashboard — MISSING BACKEND / NEEDS DESIGN

- Frontend: `/dashboard`; `dashboard.mock.ts`, student mock and demo store; `dashboard.types.ts`.
- Available APIs: students list, notifications list and engagement dashboard.
- Missing: one consolidated dashboard/pipeline summary; onboarding counts would require fetching/paginating all students or a new aggregation endpoint. Notification delivered/failed totals are not exposed as aggregate counts. “Needs attention” has no unified resource.
- Recommendation: first compose three existing calls only if dataset size is bounded; otherwise design a single scoped dashboard read endpoint rather than repeatedly downloading full collections.

### Students and student details — MISMATCH

- Frontend: `/students`, `/students/:studentId`; student mocks/types.
- Backend: student list/get/update, parents, CRO, notification history, payment history, engagement metrics.
- Matching: onboarding stage values match exactly.
- Mismatches: frontend uses `id`, `name`, embedded `assignedCRO`; backend uses `_id`, `firstName`, `lastName`, and `assignedCroId`. Contacts and stage may be null backend-side but are required frontend-side. Student details expects `currentStageSince`, `reminderCount`, `automationStatus`, and presentation-ready notification history; no single backend details response supplies these.
- Missing backend: list filter by assigned CRO; consolidated student-details read model.
- Integration approach: adapter plus parallel detail requests; do not change table components initially.

### Parents and CROs — MISSING FRONTEND

- No frontend routes, types or mocks exist.
- Backend CRUD/relationship APIs exist, but parent list/search is absent and CRO list is ADMIN-only.
- Student details can consume student parents/CRO endpoints without a standalone management UI.

### Payments and trials — MISMATCH

- Frontend: `/payments`; `payments.mock.ts`, `payment.types.ts`.
- Backend: complete payment and trial command/list APIs.
- Payment status mismatch: backend includes `refunded`; frontend does not. Backend exposes `_id`, provider order/payment IDs and history; frontend expects `id`, `studentName`, and `transactionId`.
- Trial status mismatch: backend includes `pending`; frontend does not. Backend stores IDs and grant user ID; frontend expects embedded student/CRO names and `grantedBy` display name.
- Missing backend: pagination/filtering and denormalized names. These can initially be joined from student/CRO/user queries rather than adding APIs.

### Onboarding — MISMATCH

- Parent route is a placeholder; student onboarding uses demo questions with no auth.
- Parent token validation/submission endpoints exist and align with the intended public flow.
- Student onboarding should use question-session endpoints, not the onboarding transition endpoint directly.
- Stage enum is READY; backend owns transitions.
- Missing/decision: how an authenticated student discovers the applicable `flowKey` and active session. The current frontend has no flow/session identifier source.

### Notifications — MISMATCH

- Frontend: `/notifications`; notification mock/type and demo retry.
- Backend: scoped list/details/attempts/retry.
- Enum mismatch: frontend lowercase channels and four statuses; backend uppercase channels including `IN_APP` and seven lifecycle statuses including `PENDING`, `PROCESSING`, `CANCELLED`.
- Shape mismatch: frontend expects student/recipient display names, rendered `message`, subject, address and flattened attempt number. Backend stores template key/data, recipient address and separate attempt history; it does not populate student names or return rendered provider content.
- Security concern: recipient addresses should be masked or role-filtered before display; do not blindly map raw contact details into all roles.

### Automation settings and simulation — MISMATCH / NEEDS DESIGN

- Frontend: browser-global settings and simulation clock.
- Backend: versioned automation definitions, executions, lifecycle and per-definition simulation.
- Frontend settings do not map one-to-one to a definition. `enabled` implies a global switch that the backend does not expose. Backend statuses are uppercase and broader than frontend active/paused.
- No frontend automation types, definition list/editor, execution history, or rule/action model exists.
- Simulation mismatch: frontend mutates a global browser clock; backend simulates one automation at an explicit timestamp without mutating state.

### Questions and student question sessions — MISMATCH / MISSING FRONTEND

- Frontend admin: simple flat questions (`enabled`, `order`, one equality condition); backend: question bank plus versioned flows with typed branching.
- Question type values match.
- Status mismatch: frontend boolean enabled; backend `DRAFT|ACTIVE|ARCHIVED`.
- Backend list response is `{items,total}`, unlike other paginated APIs.
- Student onboarding frontend computes visible questions and next steps locally. Backend explicitly owns branching and returns `{session,question}`; integration must remove trust in client-computed next questions.
- Missing frontend: flow management, flow publication, session resume, skip/error states, response history and statistics.

### Engagement — MISMATCH

- Frontend: `/engagement`; `EngagementRecord` in demo store.
- Backend: dashboard, per-student metrics, activities, study logs, inactivity and trends.
- Backend dashboard metrics do not return frontend rows with studentName, `studyLog`, mentor status, alert recipients, or `healthy|watch|at_risk`.
- Missing backend: mentor-session tracking and the exact frontend attention classification. These require product design, not a blind adapter.
- Frontend can immediately integrate summary cards with mapped backend dashboard fields, but the existing table needs a new composition/design decision.

### Pipeline — MISSING BACKEND / NEEDS DESIGN

- Frontend: `/pipeline`; pipeline and attention mocks/types.
- Existing APIs can provide students, onboarding stage and notifications.
- Missing: `currentStageSince` projection, per-student reminder count, per-student automation status, and a unified attention feed including bounced/invalid contact issues.
- Backend automation definitions are global/versioned; frontend toggles automation per student. These are different business concepts and must not be wired together without a product decision.

## Security findings

1. All frontend administrative routes are currently public in the browser. Route guards are required, though backend authorization remains the security boundary.
2. Navigation exposes every management feature to every visitor; filter by role for usability, never as a substitute for backend RBAC.
3. Refresh calls require `withCredentials: true`; CORS origins must remain explicit. Do not use wildcard origins with cookies.
4. Keep the JWT access token in memory. Do not persist access or refresh tokens in localStorage; the refresh token is already an HttpOnly cookie.
5. Retry requests and all commands must handle `401`, one refresh attempt, request replay, then forced sign-out. Prevent interceptor refresh loops and coordinate concurrent refresh calls.
6. Public parent onboarding tokens are bearer secrets. Avoid analytics/logging that records full URLs, and clear token-derived state after completion.
7. Mask notification recipient email/phone data unless the authenticated role genuinely needs it.
8. Do not expose provider signatures, payment webhook secrets, password fields, notification idempotency keys, or internal automation payloads through UI logs.
9. Client-side Zod validation is for UX only; backend validation remains authoritative and its structured errors should be mapped by `details[].path`.
10. Several authenticated routers rely on service-level resource checks instead of route-level role middleware. Preserve and test those checks when adding frontend role flows.

## Ordered integration plan

1. **Shared Axios client:** install the declared integration dependencies; configure `/api/v1`, credentials, request IDs, typed success/error envelopes, cancellation and normalized errors.
2. **Authentication:** implement login form, in-memory access token, refresh-cookie bootstrap, `/auth/me`, logout and coordinated single-refresh interceptor.
3. **Protected routes and role access:** add auth/role route guards, loading/unauthorized states and role-filtered navigation.
4. **Students and users:** introduce backend DTOs and adapters; replace student mocks with SWR list/detail hooks; implement ADMIN user APIs separately.
5. **Parents and CROs:** connect student relationship panels and CRO assignment; defer standalone parent management until a list/search design exists.
6. **Payments and trials:** add status adapters for `refunded`/`pending`, join display names, wire ADMIN commands with explicit confirmation and cache mutation.
7. **Onboarding:** implement public parent token form, authenticated onboarding reads, and backend-owned transitions; never infer a transition purely in the client.
8. **Notifications:** normalize enums, fetch attempts on demand, wire retry, and define a privacy-safe presentation DTO for recipient/content fields.
9. **Automation:** replace global demo settings with definition list/detail/lifecycle APIs; keep backend simulation explicit and non-mutating.
10. **Questions:** integrate admin question bank first, then flow authoring/publishing, then student session start/resume/current/answer/skip. Remove client-side branching authority.
11. **Engagement:** integrate dashboard summaries and student metrics/history; resolve mentor-session and attention-status product gaps before replacing the table.
12. **Dashboard and pipeline:** compose established hooks, then decide whether scale justifies dedicated aggregation/read-model endpoints. Resolve global-versus-student automation semantics before enabling pipeline toggles.

## Recommended first implementation slice

After review, the safest first code milestone is limited to the shared client and authentication shell: dependencies, API envelopes, auth store/provider, login, refresh coordination, protected routes, role navigation and logout. It should not yet replace feature mocks. This establishes the security and error-handling boundary that every subsequent feature hook depends on.
