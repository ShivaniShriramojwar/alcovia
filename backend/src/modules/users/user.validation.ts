import { z } from "zod";
import { ROLES } from "../../shared/constants/roles.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const userIdParams = { params: z.object({ userId: objectId }) };
export const listUsersSchema = { query: z.object({ page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().min(1).max(100).default(20), role: z.enum([ROLES.ADMIN, ROLES.CRO, ROLES.PARENT, ROLES.STUDENT]).optional(), search: z.string().trim().max(100).optional() }) };
export const updateUserSchema = { params: userIdParams.params, body: z.object({ name: z.string().trim().min(2).max(120).optional(), email: z.string().email().optional() }).strict() };
export const activeUserSchema = { params: userIdParams.params, body: z.object({ isActive: z.boolean() }).strict() };
export const roleUserSchema = { params: userIdParams.params, body: z.object({ role: z.enum([ROLES.ADMIN, ROLES.CRO, ROLES.PARENT, ROLES.STUDENT]) }).strict() };
