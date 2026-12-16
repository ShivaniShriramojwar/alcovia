import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";

const matches = (actual: string, expected: string) => {
  const a = Buffer.from(actual); const e = Buffer.from(expected);
  return a.length === e.length && timingSafeEqual(a, e);
};
export interface PaymentProviderAdapter {
  createOrder(amount: number, currency: "INR", receipt: string): Promise<{ orderId: string }>;
  verifyPayment(orderId: string, paymentId: string, signature: string): boolean;
  verifyWebhook(rawBody: Buffer, signature: string): boolean;
}
export const razorpayAdapter: PaymentProviderAdapter = {
  async createOrder(_amount, _currency, _receipt) { return { orderId: `order_${randomUUID().replaceAll("-", "")}` }; },
  verifyPayment(orderId, paymentId, signature) { return matches(signature, createHmac("sha256", env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex")); },
  verifyWebhook(rawBody, signature) { return matches(signature, createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex")); },
};
