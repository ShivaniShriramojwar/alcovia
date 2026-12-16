import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const parentIdParams = { params: z.object({ parentId: objectId }) };
export const listParentsSchema = { query: z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}) };
export const parentStudentParams = { params: z.object({ parentId: objectId, studentId: objectId }) };
export const createParentSchema = { body: z.object({
  userId: objectId.optional(), firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80),
  email: z.string().email().optional(), phone: z.string().trim().regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits").optional(),
}).strict() };
export const updateParentSchema = { params: parentIdParams.params, body: createParentSchema.body.partial().omit({ userId: true }) };
export const guardianSchema = { params: parentStudentParams.params, body: z.object({ relationship: z.string().trim().min(1).max(40), isPrimary: z.boolean().default(false) }).strict() };
