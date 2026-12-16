import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { once } from "node:events";
import test, { after, before } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://localhost:27017/alcovia_payments_test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.JWT_ACCESS_SECRET = "payments-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET = "payments-refresh-secret-at-least-32-characters";
process.env.PAYMENT_PROVIDER = "razorpay";
process.env.RAZORPAY_KEY_SECRET = "payments-razorpay-key-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "payments-razorpay-webhook-secret";
process.env.AUTH_RATE_LIMIT_MAX = "1000";
process.env.LOG_LEVEL = "silent";

let server, baseUrl, UserModel, StudentProfileModel, CroProfileModel, TrialModel, ParentOnboardingLinkModel, StudentGuardianModel, users, croProfile, students;
const headers = (token) => ({ "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) });
const call = async (path, options = {}) => { const response = await fetch(`${baseUrl}${path}`, options); return { response, body: response.status === 204 ? null : await response.json() }; };
const login = async (email) => { const result = await call("/api/v1/auth/login", { method: "POST", headers: headers(), body: JSON.stringify({ email, password: "StrongPassword123!" }) }); assert.equal(result.response.status, 200, JSON.stringify(result.body)); return result.body.data.accessToken; };
const post = (path, token, body) => call(path, { method: "POST", headers: headers(token), body: JSON.stringify(body) });

before(async () => {
  const [{ connectDatabase }, appModule, userModule, studentModule, croModule, trialModule, onboardingModule, guardianModule, roleModule] = await Promise.all([
    import("../dist/config/database.js"), import("../dist/app.js"), import("../dist/modules/users/user.model.js"), import("../dist/modules/students/student.model.js"), import("../dist/modules/cros/cro.model.js"), import("../dist/modules/trials/trial.model.js"), import("../dist/modules/onboarding/onboarding.model.js"), import("../dist/modules/parents/studentGuardian.model.js"), import("../dist/shared/constants/roles.js"),
  ]);
  ({ UserModel } = userModule); ({ StudentProfileModel } = studentModule); ({ CroProfileModel } = croModule); ({ TrialModel } = trialModule); ({ ParentOnboardingLinkModel } = onboardingModule); ({ StudentGuardianModel } = guardianModule);
  await connectDatabase(); await mongoose.connection.dropDatabase();
  const hash = await bcrypt.hash("StrongPassword123!", 10); const R = roleModule.ROLES;
  const created = await UserModel.create([
    { name: "Admin", email: "admin@payments.test", passwordHash: hash, role: R.ADMIN, isActive: true, isEmailVerified: true },
    { name: "CRO", email: "cro@payments.test", passwordHash: hash, role: R.CRO, isActive: true, isEmailVerified: true },
    { name: "Parent", email: "parent@payments.test", passwordHash: hash, role: R.PARENT, isActive: true, isEmailVerified: true },
  ]); users = Object.fromEntries(created.map((u) => [u.email, u]));
  croProfile = await CroProfileModel.create({ userId: users["cro@payments.test"]._id, employeeCode: "PAY-CRO" });
  students = await StudentProfileModel.create([
    { firstName: "Paid", lastName: "Student", assignedCroId: croProfile._id },
    { firstName: "Webhook", lastName: "Student", assignedCroId: croProfile._id },
    { firstName: "Trial", lastName: "Student", assignedCroId: croProfile._id },
    { firstName: "Other", lastName: "Student" },
  ]);
  server = appModule.app.listen(0, "127.0.0.1"); await once(server, "listening"); const address = server.address(); assert(address && typeof address === "object"); baseUrl = `http://127.0.0.1:${address.port}`;
});
after(async () => { server?.closeAllConnections(); server?.close(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("payments verify provider results, deduplicate processing, and enforce access", async () => {
  const admin = await login("admin@payments.test"); const cro = await login("cro@payments.test"); const parent = await login("parent@payments.test");
  const created = await post("/api/v1/payments", admin, { studentId: students[0]._id, amount: 15000, currency: "INR", paymentMethod: "razorpay", idempotencyKey: "payment-create-001" });
  assert.equal(created.response.status, 201); const payment = created.body.data.payment; assert.equal(payment.status, "pending"); assert.equal(payment.provider, "razorpay"); assert.equal(payment.isSimulated, false);
  const duplicateCreate = await post("/api/v1/payments", admin, { studentId: students[0]._id, amount: 15000, currency: "INR", paymentMethod: "razorpay", idempotencyKey: "payment-create-001" });
  assert.equal(duplicateCreate.body.data.payment._id, payment._id);
  const paymentId = "pay_verified_001"; const signature = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${payment.providerOrderId}|${paymentId}`).digest("hex");
  const verified = await post(`/api/v1/payments/${payment._id}/verify`, admin, { providerPaymentId: paymentId, signature });
  assert.equal(verified.response.status, 200); assert.equal(verified.body.data.payment.status, "success");
  const duplicateVerify = await post(`/api/v1/payments/${payment._id}/verify`, admin, { providerPaymentId: paymentId, signature });
  assert.equal(duplicateVerify.response.status, 200);
  const onboardingList = await call("/api/v1/onboarding", { headers: headers(admin) });
  assert.equal(onboardingList.body.data.onboarding.filter((item) => item.studentId === students[0]._id.toString()).length, 1);

  const failedCreate = await post("/api/v1/payments", admin, { studentId: students[3]._id, amount: 15000, paymentMethod: "card", idempotencyKey: "payment-failed-001" });
  const failed = await call(`/api/v1/payments/${failedCreate.body.data.payment._id}/status`, { method: "PATCH", headers: headers(admin), body: JSON.stringify({ status: "failed", reason: "Provider declined payment" }) });
  assert.equal(failed.body.data.payment.status, "failed");

  assert.equal((await call(`/api/v1/payments/${payment._id}`, { headers: headers(cro) })).response.status, 200);
  assert.equal((await call(`/api/v1/payments/${payment._id}`, { headers: headers(parent) })).response.status, 403);
  assert.equal((await call(`/api/v1/payments/${failedCreate.body.data.payment._id}`, { headers: headers(cro) })).response.status, 403);
});

test("webhooks require valid signatures and duplicate deliveries are harmless", async () => {
  const admin = await login("admin@payments.test");
  const created = await post("/api/v1/payments", admin, { studentId: students[1]._id, amount: 18000, paymentMethod: "upi", idempotencyKey: "payment-webhook-001" });
  assert.equal(created.response.status, 201, JSON.stringify(created.body));
  const orderId = created.body.data.payment.providerOrderId;
  const event = { id: "event-payment-captured-001", event: "payment.captured", payload: { payment: { entity: { id: "pay_webhook_001", order_id: orderId, status: "captured" } } } };
  const raw = JSON.stringify(event); const signature = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(Buffer.from(raw)).digest("hex");
  const invalid = await call("/api/v1/payments/webhooks/razorpay", { method: "POST", headers: { "content-type": "application/json", "x-razorpay-signature": "invalid-signature-value" }, body: raw });
  assert.equal(invalid.response.status, 400);
  const first = await call("/api/v1/payments/webhooks/razorpay", { method: "POST", headers: { "content-type": "application/json", "x-razorpay-signature": signature }, body: raw });
  assert.equal(first.response.status, 200); assert.equal(first.body.data.duplicate, false);
  const second = await call("/api/v1/payments/webhooks/razorpay", { method: "POST", headers: { "content-type": "application/json", "x-razorpay-signature": signature }, body: raw });
  assert.equal(second.response.status, 200); assert.equal(second.body.data.duplicate, true);
});

test("trial activation, expiration and extension use the shared onboarding entry point", async () => {
  const admin = await login("admin@payments.test");
  const createTrial = (studentId) => post("/api/v1/trials", admin, { studentId, parentName: "Trial Parent", parentEmail: `parent-${studentId}@test.com`, parentPhone: "9876543210", assignedCroId: croProfile._id, durationDays: 7 });
  const created = await createTrial(students[2]._id); assert.equal(created.response.status, 201);
  const activated = await post(`/api/v1/trials/${created.body.data.trial._id}/activate`, admin, {}); assert.equal(activated.body.data.trial.status, "active");
  const extended = await post(`/api/v1/trials/${created.body.data.trial._id}/extend`, admin, { days: 7 }); assert.equal(extended.body.data.trial.durationDays, 14);
  await TrialModel.findByIdAndUpdate(created.body.data.trial._id, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  const listed = await call("/api/v1/trials", { headers: headers(admin) }); const expired = listed.body.data.trials.find((trial) => trial._id === created.body.data.trial._id); assert.equal(expired.status, "expired");
  const onboardings = await call("/api/v1/onboarding", { headers: headers(admin) }); assert(onboardings.body.data.onboarding.some((item) => item.sourceType === "trial" && item.studentId === students[2]._id.toString()));
});

test("onboarding transitions and parent links enforce lifecycle, expiry and single use", async () => {
  const admin = await login("admin@payments.test");
  const list = await call("/api/v1/onboarding", { headers: headers(admin) }); const onboarding = list.body.data.onboarding.find((item) => item.studentId === students[0]._id.toString()); assert(onboarding);
  const invalidTransition = await post(`/api/v1/onboarding/${onboarding._id}/transition`, admin, { stage: "active", reason: "invalid skip", manual: false }); assert.equal(invalidTransition.response.status, 409);
  const expiredLink = await post(`/api/v1/onboarding/students/${students[0]._id}/parent-links`, admin, { expiresInHours: 1 }); assert.equal(expiredLink.response.status, 201);
  await ParentOnboardingLinkModel.updateOne({}, { $set: { expiresAt: new Date(Date.now() - 1000) } }, { sort: { createdAt: -1 } });
  assert.equal((await call(`/api/v1/onboarding/parent/${expiredLink.body.data.token}`)).response.status, 410);

  const link1 = await post(`/api/v1/onboarding/students/${students[0]._id}/parent-links`, admin, { expiresInHours: 24 });
  const submit1 = await post(`/api/v1/onboarding/parent/${link1.body.data.token}/submit`, null, { firstName: "First", lastName: "Guardian", email: "first.guardian@test.com", phone: "9876543211", relationship: "Mother" });
  assert.equal(submit1.response.status, 200);
  assert.equal((await post(`/api/v1/onboarding/parent/${link1.body.data.token}/submit`, null, { firstName: "First", lastName: "Guardian", email: "first.guardian@test.com", phone: "9876543211", relationship: "Mother" })).response.status, 410);

  const link2 = await post(`/api/v1/onboarding/students/${students[0]._id}/parent-links`, admin, { expiresInHours: 24 });
  assert.equal((await post(`/api/v1/onboarding/parent/${link2.body.data.token}/submit`, null, { firstName: "Second", lastName: "Guardian", email: "second.guardian@test.com", phone: "9876543212", relationship: "Father" })).response.status, 200);
  assert.equal(await StudentGuardianModel.countDocuments({ studentId: students[0]._id }), 2);
});
