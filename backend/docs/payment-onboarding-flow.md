# Payment, trial and onboarding flow

The frontend names Razorpay as the payment gateway and uses INR with `razorpay`, `upi`, `card`, and `bank_transfer` payment methods. The backend therefore exposes a Razorpay adapter boundary. The current adapter simulates order creation but performs backend HMAC verification; no live provider API is called until provider credentials and APIs are introduced.

Payments and trials are separate records. A verified payment or activated trial calls the same idempotent onboarding entry point. A unique source key prevents the same payment, webhook, or trial from initiating onboarding twice.

Onboarding follows the frontend stages:

1. `payment_completed`
2. `parent_form_pending`
3. `app_activation_pending`
4. `student_onboarding`
5. `active`

Every transition is validated and appended to history. Parent links contain random tokens, but MongoDB stores only SHA-256 hashes. Consuming a link is atomic, creates or reuses the parent profile, creates the unique StudentGuardian relation, and moves onboarding forward. Notification delivery is intentionally deferred.
