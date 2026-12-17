import test from "node:test";
import assert from "node:assert/strict";
import { dateKey } from "../dist/modules/engagement/engagement.service.js";
import { MENTOR_SESSION_STATUSES } from "../dist/modules/engagement/mentor-session.model.js";
import { createMentorSession } from "../dist/modules/engagement/mentor-session.validation.js";

test("engagement date keys use Asia/Kolkata boundaries", () => {
  assert.equal(dateKey(new Date("2026-12-17T18:29:59.000Z")), "2026-12-17");
  assert.equal(dateKey(new Date("2026-12-17T18:30:00.000Z")), "2026-12-18");
});

test("mentor session validation accepts an authenticated session shape", () => {
  assert.deepEqual(MENTOR_SESSION_STATUSES, ["SCHEDULED", "ATTENDED", "COMPLETED", "MISSED", "CANCELLED"]);
  const result = createMentorSession.body.safeParse({ studentId: "507f1f77bcf86cd799439011", mentorUserId: "507f1f77bcf86cd799439012", scheduledStart: "2026-12-18T10:00:00Z", scheduledEnd: "2026-12-18T11:00:00Z" });
  assert.equal(result.success, true);
});
