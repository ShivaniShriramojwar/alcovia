import { z } from "zod";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const startSimulationSchema = { body: z.object({ studentId: objectId, at: z.coerce.date() }) };
export const advanceSimulationSchema = { body: z.object({ hours: z.number().positive().max(24 * 31) }) };
