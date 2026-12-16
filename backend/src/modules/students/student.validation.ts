import { z } from "zod";
import { ONBOARDING_STAGES } from "./student.types.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const studentIdParams = { params: z.object({ studentId: objectId }) };
export const createStudentSchema = { body: z.object({ userId: objectId.optional(), firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80), email: z.string().email().optional(), phone: z.string().trim().regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits").optional(), onboardingStage: z.enum(ONBOARDING_STAGES).optional() }).strict() };
export const updateStudentSchema = { params: studentIdParams.params, body: createStudentSchema.body.partial().omit({ userId: true }) };
export const listStudentsSchema = { query: z.object({ search: z.string().trim().max(100).optional(), stage: z.enum(ONBOARDING_STAGES).optional(), page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().min(1).max(100).default(20), sort: z.enum(["asc", "desc"]).default("desc") }) };
export const assignCroSchema = { params: studentIdParams.params, body: z.object({ croId: objectId }).strict() };
