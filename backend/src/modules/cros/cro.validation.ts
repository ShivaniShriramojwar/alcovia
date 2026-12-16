import { z } from "zod";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const croIdParams = { params: z.object({ croId: objectId }) };
export const croStudentParams = { params: z.object({ croId: objectId, studentId: objectId }) };
export const createCroSchema = { body: z.object({ name: z.string().trim().min(2).max(120), email: z.string().email(), password: z.string().min(12).max(128), employeeCode: z.string().trim().min(2).max(30) }).strict() };
export const updateCroSchema = { params: croIdParams.params, body: z.object({ employeeCode: z.string().trim().min(2).max(30).optional() }).strict() };
export const activeCroSchema = { params: croIdParams.params, body: z.object({ isActive: z.boolean() }).strict() };
