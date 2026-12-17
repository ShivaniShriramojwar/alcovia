import assert from "node:assert/strict";
import test from "node:test";
import { nextAllowedReminderTime, reminderDecision } from "../dist/modules/notifications/notification.service.js";

test("quiet hours defer 10 PM IST until 8 AM and allow the boundary", () => {
  const tenPm = new Date("2026-12-17T16:30:00.000Z");
  assert.equal(nextAllowedReminderTime(tenPm).toISOString(), "2026-12-18T02:30:00.000Z");
  const eightPm = new Date("2026-12-17T14:30:00.000Z");
  assert.equal(nextAllowedReminderTime(eightPm).toISOString(), "2026-12-18T02:30:00.000Z");
  const eightAm = new Date("2026-12-18T02:30:00.000Z");
  assert.equal(nextAllowedReminderTime(eightAm).toISOString(), eightAm.toISOString());
});

test("shared reminder decision distinguishes deferral, processing, and obsolete stages", () => {
  const due = new Date("2026-12-17T16:30:00.000Z");
  assert.equal(reminderDecision("parent_form_pending", "parent_form_pending", due, due).kind, "DEFER");
  assert.equal(reminderDecision("parent_form_pending", "parent_form_pending", due, new Date("2026-12-18T02:30:00.000Z")).kind, "PROCESS");
  assert.equal(reminderDecision("app_activation_pending", "parent_form_pending", due, due).reason, "parent-form-completed");
  assert.equal(reminderDecision("active", "parent_form_pending", due, due).reason, "onboarding-stage-changed");
});
