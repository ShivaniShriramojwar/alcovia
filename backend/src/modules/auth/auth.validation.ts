import { z } from "zod";

export const loginRequestSchema = {
  body: z.object({
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    password: z.string().min(1).max(128),
  }).strict(),
};

export const sessionParamsSchema = {
  params: z.object({
    sessionId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid session ID"),
  }),
};

export type LoginBody = z.infer<typeof loginRequestSchema.body>;
export type SessionParams = z.infer<typeof sessionParamsSchema.params>;
