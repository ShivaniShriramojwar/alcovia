import { z } from "zod";
import { AUTOMATION_TRIGGER_EVENTS } from "../../shared/events/domain-events.js";
import { CONDITION_FIELDS } from "./automation.types.js";
import { NOTIFICATION_CHANNELS } from "../notifications/notification.types.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
const condition = z.object({ field: z.enum(CONDITION_FIELDS), operator: z.enum(["EQUALS", "NOT_EQUALS", "LESS_THAN", "GREATER_THAN", "OLDER_THAN_HOURS", "WITHIN_HOURS"]), value: z.union([z.string(), z.number()]) });
const rule = z.object({ logic: z.enum(["AND", "OR"]), conditions: z.array(condition).max(20) });
const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("SEND_NOTIFICATION"), templateKey: z.string().min(1), channel: z.enum(NOTIFICATION_CHANNELS), fallbackChannel: z.enum(NOTIFICATION_CHANNELS).optional() }),
  z.object({ type: z.literal("SCHEDULE_REMINDER"), maxReminders: z.number().int().positive().max(20).optional() }), z.object({ type: z.literal("CANCEL_REMINDER") }),
  z.object({ type: z.literal("ESCALATE_TO_CRO"), templateKey: z.string().min(1) }), z.object({ type: z.literal("UPDATE_EXECUTION_STATE"), state: z.string().min(1) }), z.object({ type: z.literal("COMPLETE_AUTOMATION") }), z.object({ type: z.literal("PAUSE_AUTOMATION") }),
]);
const schedule = z.object({ intervalHours: z.number().positive().default(4), maxReminders: z.number().int().positive().max(20).default(3), timezone: z.literal("Asia/Kolkata").default("Asia/Kolkata"), quietStartHour: z.number().int().min(0).max(23).default(20), quietEndHour: z.number().int().min(0).max(23).default(8) });
export const createAutomationSchema = { body: z.object({ name: z.string().min(1).max(120), description: z.string().max(500).default(""), trigger: z.enum(AUTOMATION_TRIGGER_EVENTS), rule, actions: z.array(action).min(1).max(20), schedule: schedule.default({ intervalHours: 4, maxReminders: 3, timezone: "Asia/Kolkata", quietStartHour: 20, quietEndHour: 8 }) }) };
export const updateAutomationSchema = { params: z.object({ id: objectId }), body: createAutomationSchema.body.partial() };
export const automationIdSchema = { params: z.object({ id: objectId }) };
export const simulateAutomationSchema = { params: z.object({ id: objectId }), body: z.object({ studentId: objectId, at: z.coerce.date(), data: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.coerce.date(), z.null()])).default({}) }) };
