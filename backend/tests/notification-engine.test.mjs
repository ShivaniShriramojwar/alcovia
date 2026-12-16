import assert from "node:assert/strict";
import test from "node:test";

import { nextAllowedReminderTime } from "../dist/modules/notifications/notification.service.js";
import { emailProvider } from "../dist/modules/notifications/providers/email.provider.js";
import { smsProvider } from "../dist/modules/notifications/providers/sms.provider.js";
import { whatsappProvider } from "../dist/modules/notifications/providers/whatsapp.provider.js";

test("mock notification providers return acceptance without claiming delivery", async () => {
  for (const [provider, channel, recipient] of [
    [emailProvider, "EMAIL", "parent@example.com"],
    [smsProvider, "SMS", "+919999999999"],
    [whatsappProvider, "WHATSAPP", "+919999999999"],
  ]) {
    const result = await provider.send({ channel, recipient, body: "Welcome", idempotencyKey: `${channel}-one` });
    assert.ok(result.providerMessageId);
    assert.ok(result.acceptedAt instanceof Date);
    assert.equal("deliveredAt" in result, false);
  }
});

test("mock providers distinguish retryable and permanent failures", async () => {
  await assert.rejects(
    emailProvider.send({ channel: "EMAIL", recipient: "parent@example.com", body: "[FAIL_RETRYABLE]", idempotencyKey: "retryable" }),
    (error) => error.retryable === true,
  );
  await assert.rejects(
    smsProvider.send({ channel: "SMS", recipient: "+919999999999", body: "[FAIL_PERMANENT]", idempotencyKey: "permanent" }),
    (error) => error.retryable === false,
  );
});

test("quiet hours move reminders to 08:00 Asia/Kolkata", () => {
  const duringQuietHours = new Date("2026-12-16T16:30:00.000Z"); // 22:00 IST
  assert.equal(nextAllowedReminderTime(duringQuietHours).toISOString(), "2026-12-17T02:30:00.000Z");
  const allowed = new Date("2026-12-16T06:30:00.000Z"); // 12:00 IST
  assert.equal(nextAllowedReminderTime(allowed).toISOString(), allowed.toISOString());
});
