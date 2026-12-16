import { model, Schema, type Types } from "mongoose";
import { PAYMENT_METHODS, PAYMENT_STATUSES, type PaymentRecord } from "./payment.types.js";
const historySchema = new Schema({ status: { type: String, enum: PAYMENT_STATUSES, required: true }, at: { type: Date, required: true }, reason: { type: String, default: null }, source: { type: String, enum: ["api", "verification", "webhook", "refund"], required: true } }, { _id: false });
const paymentSchema = new Schema<PaymentRecord>({
  studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, index: true }, amount: { type: Number, required: true, min: 1 }, currency: { type: String, enum: ["INR"], default: "INR" }, status: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true }, paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true }, provider: { type: String, enum: ["mock", "razorpay"], required: true }, isSimulated: { type: Boolean, required: true }, providerOrderId: { type: String, required: true, unique: true }, providerPaymentId: { type: String, default: undefined }, idempotencyKey: { type: String, required: true, unique: true }, failureReason: { type: String, default: null }, refundedAt: { type: Date, default: null }, paidAt: { type: Date, default: null }, history: { type: [historySchema], default: [] }, onboardingInitiatedAt: { type: Date, default: null },
}, { timestamps: true });
paymentSchema.index({ providerPaymentId: 1 }, { unique: true, partialFilterExpression: { providerPaymentId: { $type: "string" } } });

export interface WebhookEventRecord { _id: Types.ObjectId; providerEventId: string; eventType: string; receivedAt: Date; processedAt: Date | null; }
const webhookEventSchema = new Schema<WebhookEventRecord>({ providerEventId: { type: String, required: true, unique: true }, eventType: { type: String, required: true }, receivedAt: { type: Date, required: true }, processedAt: { type: Date, default: null } });
export const PaymentModel = model<PaymentRecord>("Payment", paymentSchema);
export const PaymentWebhookEventModel = model<WebhookEventRecord>("PaymentWebhookEvent", webhookEventSchema);
