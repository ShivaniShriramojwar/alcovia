import { z } from "zod";
import { ONBOARDING_STAGES } from "../students/student.types.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const onboardingIdParams = { params: z.object({ onboardingId: objectId }) };
export const onboardingStudentParams = { params: z.object({ studentId: objectId }) };
export const listOnboardingSchema = { query: z.object({
  stage: z.enum(ONBOARDING_STAGES).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}) };
export const parentTokenParams = { params: z.object({ token: z.string().min(32).max(200) }) };
export const createParentLinkSchema = { params: z.object({ studentId: objectId }), body: z.object({ expiresInHours: z.number().int().min(1).max(168).default(48) }).default({ expiresInHours: 48 }) };
export const transitionSchema = { params: onboardingIdParams.params, body: z.object({ stage: z.enum(ONBOARDING_STAGES), reason: z.string().trim().min(3).max(300), manual: z.boolean().default(false) }).strict() };
export const parentFormSchema = { params: parentTokenParams.params, body: z.object({ firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80), email: z.string().email(), phone: z.string().trim().regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"), relationship: z.string().trim().min(1).max(40) }).strict() };
