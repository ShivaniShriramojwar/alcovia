import { z } from "zod";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "./payment.types.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier");
export const paymentIdParams = { params: z.object({ paymentId: objectId }) };
export const studentPaymentParams = { params: z.object({ studentId: objectId }) };
export const listPaymentsSchema = { query: z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(PAYMENT_STATUSES).optional(),
  studentId: objectId.optional(),
}) };
export const createPaymentSchema = { body: z.object({ studentId: objectId, amount: z.number().positive(), currency: z.literal("INR").default("INR"), paymentMethod: z.enum(PAYMENT_METHODS), idempotencyKey: z.string().trim().min(8).max(120) }).strict() };
export const verifyPaymentSchema = { params: paymentIdParams.params, body: z.object({ providerPaymentId: z.string().min(3).max(120), signature: z.string().min(16).max(256) }).strict() };
export const updatePaymentSchema = { params: paymentIdParams.params, body: z.object({ status: z.enum(PAYMENT_STATUSES).exclude(["success"]), reason: z.string().trim().min(3).max(300).nullable().default(null) }).strict() };
export const refundPaymentSchema = { params: paymentIdParams.params, body: z.object({ reason: z.string().trim().min(3).max(300) }).strict() };
