import { z } from "zod";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const createMentorSession = { body: z.object({ studentId: objectId, mentorUserId: objectId, scheduledStart: z.coerce.date(), scheduledEnd: z.coerce.date() }).strict() };
export const listMentorSessions = { query: z.object({ studentId: objectId.optional(), from: z.coerce.date().optional(), to: z.coerce.date().optional(), status: z.enum(["SCHEDULED", "ATTENDED", "COMPLETED", "MISSED", "CANCELLED"]).optional(), page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().min(1).max(100).default(20) }) };
export const mentorSessionParams = { params: z.object({ id: objectId }) };
export const updateMentorSession = { params: z.object({ id: objectId }), body: z.object({ status: z.enum(["ATTENDED", "COMPLETED", "MISSED", "CANCELLED"]) }).strict() };
