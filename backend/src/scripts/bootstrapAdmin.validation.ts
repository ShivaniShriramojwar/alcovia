import { z } from "zod";

export const bootstrapInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  password: z.string().min(16).max(128)
    .regex(/[A-Z]/, "must contain an uppercase letter")
    .regex(/[a-z]/, "must contain a lowercase letter")
    .regex(/[0-9]/, "must contain a number")
    .regex(/[^A-Za-z0-9]/, "must contain a symbol"),
});
