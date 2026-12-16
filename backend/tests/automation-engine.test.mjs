import assert from "node:assert/strict";
import test from "node:test";
import { evaluateCondition, evaluateRule } from "../dist/modules/automation/automation.service.js";
import { fixedClock } from "../dist/shared/utils/clock.js";

const clock = fixedClock(new Date("2026-12-16T06:30:00.000Z"));

test("automation rule engine evaluates typed AND and OR conditions", () => {
  const data = { onboardingStage: "parent_form_pending", reminderCount: 2, paymentStatus: "pending" };
  assert.equal(evaluateRule({ logic: "AND", conditions: [{ field: "onboardingStage", operator: "EQUALS", value: "parent_form_pending" }, { field: "reminderCount", operator: "LESS_THAN", value: 3 }] }, data, clock), true);
  assert.equal(evaluateRule({ logic: "OR", conditions: [{ field: "paymentStatus", operator: "EQUALS", value: "success" }, { field: "reminderCount", operator: "GREATER_THAN", value: 1 }] }, data, clock), true);
  assert.equal(evaluateRule({ logic: "AND", conditions: [{ field: "paymentStatus", operator: "EQUALS", value: "success" }] }, data, clock), false);
});

test("automation duration conditions use an injected clock", () => {
  const data = { lastStudyLogAt: "2026-12-15T18:30:00.000Z", trialExpiresAt: "2026-12-16T18:30:00.000Z" };
  assert.equal(evaluateCondition({ field: "lastStudyLogAt", operator: "OLDER_THAN_HOURS", value: 8 }, data, clock), true);
  assert.equal(evaluateCondition({ field: "trialExpiresAt", operator: "WITHIN_HOURS", value: 24 }, data, clock), true);
});
