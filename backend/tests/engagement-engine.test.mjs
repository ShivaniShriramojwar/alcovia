import assert from "node:assert/strict";import test from "node:test";import{dateKey}from"../dist/modules/engagement/engagement.service.js";
test("engagement summaries use Asia/Kolkata calendar dates",()=>{assert.equal(dateKey(new Date("2026-12-16T20:00:00.000Z")),"2026-12-17");assert.equal(dateKey(new Date("2026-12-16T10:00:00.000Z")),"2026-12-16");});
