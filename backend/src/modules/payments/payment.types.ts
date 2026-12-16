import type { Types } from "mongoose";
export const PAYMENT_STATUSES = ["pending", "success", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_METHODS = ["razorpay", "upi", "card", "bank_transfer"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PaymentProvider = "mock" | "razorpay";
export interface PaymentHistoryEntry { status: PaymentStatus; at: Date; reason: string | null; source: "api" | "verification" | "webhook" | "refund"; }
export interface PaymentRecord { _id: Types.ObjectId; studentId: Types.ObjectId; amount: number; currency: "INR"; status: PaymentStatus; paymentMethod: PaymentMethod; provider: PaymentProvider; isSimulated: boolean; providerOrderId: string; providerPaymentId: string | null; idempotencyKey: string; failureReason: string | null; refundedAt: Date | null; paidAt: Date | null; history: PaymentHistoryEntry[]; onboardingInitiatedAt: Date | null; createdAt: Date; updatedAt: Date; }
