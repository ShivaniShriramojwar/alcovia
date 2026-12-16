import assert from "node:assert/strict";
import { once } from "node:events";
import test, { after, before } from "node:test";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

process.env.NODE_ENV = "production";
process.env.MONGODB_URI = "mongodb://localhost:27017/alcovia_payments_mock_test";
process.env.REDIS_URL = "redis://localhost:6379";
process.env.JWT_ACCESS_SECRET = "mock-payments-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET = "mock-payments-refresh-secret-at-least-32-characters";
process.env.PAYMENT_PROVIDER = "mock";
delete process.env.RAZORPAY_KEY_SECRET;
delete process.env.RAZORPAY_WEBHOOK_SECRET;
process.env.LOG_LEVEL = "silent";

let server, baseUrl, studentId;
const headers = (token) => ({ "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) });
const call = async (path, options = {}) => { const response = await fetch(`${baseUrl}${path}`, options); return { response, body: await response.json() }; };

before(async () => {
  const [{ connectDatabase }, { app }, { UserModel }, { StudentProfileModel }, { ROLES }] = await Promise.all([
    import("../dist/config/database.js"), import("../dist/app.js"), import("../dist/modules/users/user.model.js"), import("../dist/modules/students/student.model.js"), import("../dist/shared/constants/roles.js"),
  ]);
  await connectDatabase();
  await mongoose.connection.dropDatabase();
  await UserModel.create({ name: "Mock Admin", email: "mock-admin@payments.test", passwordHash: await bcrypt.hash("StrongPassword123!", 10), role: ROLES.ADMIN, isActive: true, isEmailVerified: true });
  studentId = (await StudentProfileModel.create({ firstName: "Simulated", lastName: "Student" }))._id.toString();
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => { server?.closeAllConnections(); server?.close(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("production mock payments are explicit and cannot be mistaken for Razorpay verification", async () => {
  const login = await call("/api/v1/auth/login", { method: "POST", headers: headers(), body: JSON.stringify({ email: "mock-admin@payments.test", password: "StrongPassword123!" }) });
  assert.equal(login.response.status, 200, JSON.stringify(login.body));
  const token = login.body.data.accessToken;
  const created = await call("/api/v1/payments", { method: "POST", headers: headers(token), body: JSON.stringify({ studentId, amount: 15000, currency: "INR", paymentMethod: "razorpay", idempotencyKey: "mock-payment-create-001" }) });
  assert.equal(created.response.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.payment.provider, "mock");
  assert.equal(created.body.data.payment.isSimulated, true);
  assert.match(created.body.data.payment.providerOrderId, /^mock_order_/);

  const verify = await call(`/api/v1/payments/${created.body.data.payment._id}/verify`, { method: "POST", headers: headers(token), body: JSON.stringify({ providerPaymentId: "pay_not_real", signature: "not-a-real-signature" }) });
  assert.equal(verify.response.status, 409);
  assert.equal(verify.body.error.code, "PAYMENT_PROVIDER_MOCK");

  const completed = await call(`/api/v1/payments/${created.body.data.payment._id}/simulate-success`, { method: "POST", headers: headers(token), body: "{}" });
  assert.equal(completed.response.status, 200, JSON.stringify(completed.body));
  assert.equal(completed.body.data.payment.status, "success");
  assert.equal(completed.body.data.payment.provider, "mock");
  assert.equal(completed.body.data.payment.isSimulated, true);
  assert.match(completed.body.data.payment.providerPaymentId, /^mock_payment_/);
});
