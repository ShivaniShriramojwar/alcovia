import test from "node:test";
import assert from "node:assert/strict";
import { localDateKey, cutoffAt } from "../dist/modules/engagement/daily-study-log.service.js";
import { nextAllowedReminderTime } from "../dist/modules/notifications/notification.service.js";

test("daily cutoff uses the Asia/Kolkata calendar boundary", () => {
  assert.equal(localDateKey(new Date("2026-12-17T18:29:59Z")), "2026-12-17");
  assert.equal(localDateKey(new Date("2026-12-17T18:30:00Z")), "2026-12-18");
  assert.equal(cutoffAt("2026-12-18", 18).toISOString(), "2026-12-18T12:30:00.000Z");
});

test("a follow-up due in quiet hours moves to the next 8 AM IST", () => {
  assert.equal(nextAllowedReminderTime(new Date("2026-12-18T16:30:00Z")).toISOString(), "2026-12-19T02:30:00.000Z");
});
