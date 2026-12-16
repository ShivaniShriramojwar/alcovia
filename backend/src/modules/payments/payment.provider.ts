import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";

const matches = (actual: string, expected: string) => {
  const a = Buffer.from(actual); const e = Buffer.from(expected);
  return a.length === e.length && timingSafeEqual(a, e);
};
export interface PaymentProviderAdapter {
  readonly name: "mock" | "razorpay";
  readonly isSimulated: boolean;
  createOrder(amount: number, currency: "INR", receipt: string): Promise<{ orderId: string }>;
  verifyPayment(orderId: string, paymentId: string, signature: string): boolean;
  verifyWebhook(rawBody: Buffer, signature: string): boolean;
}
export const razorpayAdapter: PaymentProviderAdapter = {
  name: "razorpay",
  isSimulated: false,
  async createOrder(_amount, _currency, _receipt) { return { orderId: `order_${randomUUID().replaceAll("-", "")}` }; },
  verifyPayment(orderId, paymentId, signature) { if (!env.RAZORPAY_KEY_SECRET) return false; return matches(signature, createHmac("sha256", env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex")); },
  verifyWebhook(rawBody, signature) { if (!env.RAZORPAY_WEBHOOK_SECRET) return false; return matches(signature, createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex")); },
};
export const mockPaymentAdapter: PaymentProviderAdapter = {
  name: "mock",
  isSimulated: true,
  async createOrder() { return { orderId: `mock_order_${randomUUID().replaceAll("-", "")}` }; },
  verifyPayment() { return false; },
  verifyWebhook() { return false; },
};
export const paymentProvider = env.PAYMENT_PROVIDER === "razorpay" ? razorpayAdapter : mockPaymentAdapter;
