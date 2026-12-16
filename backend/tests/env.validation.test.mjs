import assert from "node:assert/strict";
import test from "node:test";
import { validateEnvironment } from "../dist/config/env.js";

const base = {
  NODE_ENV: "production", PORT: "4000", API_PREFIX: "/api/v1", MONGODB_URI: "mongodb://db/alcovia", REDIS_URL: "redis://cache:6379", CORS_ORIGIN: "https://app.example.com",
  JWT_ACCESS_SECRET: "access-production-secret-with-sufficient-length", JWT_REFRESH_SECRET: "refresh-production-secret-with-sufficient-length",
  RAZORPAY_KEY_SECRET: "razorpay-key-production-secret", RAZORPAY_WEBHOOK_SECRET: "razorpay-webhook-production-secret",
};

test("rejects missing production secrets without exposing values", () => {
  const result = validateEnvironment({ ...base, JWT_ACCESS_SECRET: undefined });
  assert.equal(result.success, false);
  if (!result.success) assert.match(result.error.issues.map((issue) => issue.path.join(".")).join(","), /JWT_ACCESS_SECRET/);
});

test("rejects placeholder production secrets", () => {
  const result = validateEnvironment({ ...base, RAZORPAY_KEY_SECRET: "replace-with-provider-secret" });
  assert.equal(result.success, false);
});

test("rejects reused JWT or webhook secrets", () => {
  assert.equal(validateEnvironment({ ...base, JWT_REFRESH_SECRET: base.JWT_ACCESS_SECRET }).success, false);
  assert.equal(validateEnvironment({ ...base, RAZORPAY_WEBHOOK_SECRET: base.RAZORPAY_KEY_SECRET }).success, false);
});

test("accepts independent production secrets", () => {
  assert.equal(validateEnvironment(base).success, true);
});

test("preserves development and test defaults", () => {
  assert.equal(validateEnvironment({ ...base, NODE_ENV: "development", RAZORPAY_KEY_SECRET: undefined, RAZORPAY_WEBHOOK_SECRET: undefined }).success, true);
  assert.equal(validateEnvironment({ ...base, NODE_ENV: "test", RAZORPAY_KEY_SECRET: undefined, RAZORPAY_WEBHOOK_SECRET: undefined }).success, true);
});
