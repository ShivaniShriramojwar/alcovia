import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import test from "node:test";

import express from "express";
import { z } from "zod";

import { errorHandler } from "../dist/middleware/errorHandler.js";
import { notFound } from "../dist/middleware/notFound.js";
import { authenticationRateLimiter } from "../dist/middleware/rateLimiter.js";
import { requestId } from "../dist/middleware/requestId.js";
import { validate } from "../dist/middleware/validate.js";
import { httpLogger } from "../dist/shared/logger/logger.js";

const startTestApplication = async () => {
  const application = express();
  application.use(requestId);
  application.use(httpLogger);
  application.use(express.json());
  application.post(
    "/validate",
    validate({ body: z.object({ name: z.string().min(1) }) }),
    (_request, response) => response.json({ success: true, validated: response.locals.validated }),
  );
  application.get("/unexpected", () => {
    throw new Error("test-only unexpected error");
  });
  application.use("/limited", authenticationRateLimiter, (_request, response) => response.json({ success: true }));
  application.use(notFound);
  application.use(errorHandler);

  const server = application.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address === "object");
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
};

test("core middleware HTTP behavior", async (context) => {
  const { server, baseUrl } = await startTestApplication();
  context.after(() => server.close());

  const requestIdValue = "middleware-test-request";
  const validResponse = await fetch(`${baseUrl}/validate`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-request-id": requestIdValue },
    body: JSON.stringify({ name: "Alcovia" }),
  });
  assert.equal(validResponse.status, 200);
  assert.equal(validResponse.headers.get("x-request-id"), requestIdValue);

  const invalidResponse = await fetch(`${baseUrl}/validate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "" }),
  });
  assert.equal(invalidResponse.status, 400);
  const invalidBody = await invalidResponse.json();
  assert.equal(invalidBody.error.code, "VALIDATION_ERROR");
  assert.equal(invalidBody.error.details[0].path, "body.name");

  const missingResponse = await fetch(`${baseUrl}/missing`);
  assert.equal(missingResponse.status, 404);
  const missingBody = await missingResponse.json();
  assert.equal(missingBody.error.code, "NOT_FOUND");
  assert.equal(missingBody.requestId, missingResponse.headers.get("x-request-id"));

  const unexpectedResponse = await fetch(`${baseUrl}/unexpected`);
  assert.equal(unexpectedResponse.status, 500);
  const unexpectedBody = await unexpectedResponse.json();
  assert.equal(unexpectedBody.error.code, "INTERNAL_SERVER_ERROR");

  let limitedResponse;
  const authenticationLimit = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 100);
  for (let attempt = 0; attempt <= authenticationLimit; attempt += 1) {
    limitedResponse = await fetch(`${baseUrl}/limited`);
  }
  assert.equal(limitedResponse?.status, 429);
  const limitedBody = await limitedResponse.json();
  assert.equal(limitedBody.error.code, "RATE_LIMIT_EXCEEDED");
});

test("production logger includes request data and redacts sensitive headers", () => {
  const script = `
    import express from "express";
    import { once } from "node:events";
    import { requestId } from "./dist/middleware/requestId.js";
    import { httpLogger } from "./dist/shared/logger/logger.js";
    const app = express();
    app.use(requestId, httpLogger);
    app.get("/log-check", (_request, response) => response.status(201).json({ ok: true }));
    app.get("/api/v1/onboarding/parent/:token", (_request, response) => response.json({ ok: true }));
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    await fetch("http://127.0.0.1:" + address.port + "/log-check", {
      headers: { authorization: "Bearer super-secret-token", cookie: "session=super-secret-cookie" },
    });
    await fetch("http://127.0.0.1:" + address.port + "/api/v1/onboarding/parent/secure-parent-token-value");
    await new Promise((resolve) => server.close(resolve));
  `;
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", script], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      ...process.env,
      NODE_ENV: "production",
      JWT_ACCESS_SECRET: "middleware-production-access-secret",
      JWT_REFRESH_SECRET: "middleware-production-refresh-secret",
      RAZORPAY_KEY_SECRET: "middleware-production-provider-key",
      RAZORPAY_WEBHOOK_SECRET: "middleware-production-webhook-key",
    },
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /"method":"GET"/);
  assert.match(result.stdout, /"url":"\/log-check"/);
  assert.match(result.stdout, /"statusCode":201/);
  assert.match(result.stdout, /"responseTime":/);
  assert.doesNotMatch(result.stdout, /super-secret-token|super-secret-cookie/);
  assert.doesNotMatch(result.stdout, /secure-parent-token-value/);
  assert.match(result.stdout, /\/onboarding\/parent\/\[REDACTED\]/);
  assert.match(result.stdout, /\[REDACTED\]/);
});
