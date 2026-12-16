import { z } from "zod";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const trialIdParams = { params: z.object({ trialId: objectId }) };
export const studentTrialParams = { params: z.object({ studentId: objectId }) };
export const createTrialSchema = { body: z.object({ studentId: objectId, parentName: z.string().trim().min(2).max(160), parentEmail: z.string().email(), parentPhone: z.string().trim().regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"), assignedCroId: objectId, durationDays: z.number().int().min(1).max(90) }).strict() };
export const extendTrialSchema = { params: trialIdParams.params, body: z.object({ days: z.number().int().min(1).max(90) }).strict() };
export const cancelTrialSchema = { params: trialIdParams.params, body: z.object({ reason: z.string().trim().min(3).max(300) }).strict() };
