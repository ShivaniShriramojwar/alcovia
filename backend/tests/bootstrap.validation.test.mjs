import assert from "node:assert/strict";
import test from "node:test";
import { bootstrapInputSchema } from "../dist/scripts/bootstrapAdmin.validation.js";

test("requires strong bootstrap passwords and normalizes email", () => {
  assert.throws(() => bootstrapInputSchema.parse({ name: "Admin", email: "admin@example.com", password: "weak-password" }));
  const parsed = bootstrapInputSchema.parse({ name: "Admin", email: " ADMIN@EXAMPLE.COM ", password: "Strong-Bootstrap-123!" });
  assert.equal(parsed.email, "admin@example.com");
  assert.equal(parsed.password, "Strong-Bootstrap-123!");
});

test("rejects invalid bootstrap email and short name", () => {
  assert.throws(() => bootstrapInputSchema.parse({ name: "A", email: "invalid", password: "Strong-Bootstrap-123!" }));
});
