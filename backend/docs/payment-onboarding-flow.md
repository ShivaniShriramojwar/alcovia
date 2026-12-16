# Payment, trial and onboarding flow

Set `PAYMENT_PROVIDER=mock` for assignment and demonstration deployments. Razorpay credentials are not read or required in this mode. Created payment API records explicitly contain `provider: "mock"` and `isSimulated: true`, and generated identifiers start with `mock_order_` / `mock_payment_`. Complete a demo payment through `POST /api/v1/payments/:paymentId/simulate-success`. This changes application state and starts onboarding, but it is **not** a verified Razorpay transaction and must never be represented as one. Razorpay verification and webhook endpoints reject requests while mock mode is active.

Set `PAYMENT_PROVIDER=razorpay` only with independently configured, non-placeholder `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET`. In this mode the simulation endpoint is disabled, payment signatures are checked server-side using `HMAC-SHA256(orderId|paymentId)`, and webhook signatures are checked against the raw request body before events are processed. The adapter boundary currently creates local order identifiers and does not call Razorpay's order API; live payment capture remains out of scope until that integration is implemented.

Payments and trials are separate records. A verified payment or activated trial calls the same idempotent onboarding entry point. A unique source key prevents the same payment, webhook, or trial from initiating onboarding twice.

Onboarding follows the frontend stages:

1. `payment_completed`
2. `parent_form_pending`
3. `app_activation_pending`
4. `student_onboarding`
5. `active`

Every transition is validated and appended to history. Parent links contain random tokens, but MongoDB stores only SHA-256 hashes. Consuming a link is atomic, creates or reuses the parent profile, creates the unique StudentGuardian relation, and moves onboarding forward. Notification delivery is intentionally deferred.
