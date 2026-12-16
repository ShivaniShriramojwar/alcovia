import { Types } from "mongoose";
import { PaymentModel, PaymentWebhookEventModel } from "./payment.model.js";
import type { PaymentMethod, PaymentProvider, PaymentStatus } from "./payment.types.js";
export const paymentRepository = {
  findByIdempotencyKey: (key: string) => PaymentModel.findOne({ idempotencyKey: key }).exec(),
  findById: (id: string) => PaymentModel.findById(id).exec(),
  findByOrderId: (orderId: string) => PaymentModel.findOne({ providerOrderId: orderId }).exec(),
  create: (input: { studentId: string; amount: number; paymentMethod: PaymentMethod; idempotencyKey: string; provider: PaymentProvider; isSimulated: boolean; providerOrderId: string }) => PaymentModel.create({ ...input, currency: "INR", history: [{ status: "pending", at: new Date(), reason: null, source: "api" }] }),
  list: async (options: { studentIds?: Types.ObjectId[]; studentId?: string; status?: PaymentStatus; page: number; limit: number }) => {
    const filter: Record<string, unknown> = {};
    if (options.studentIds) filter.studentId = { $in: options.studentIds };
    if (options.studentId) {
      const requested = new Types.ObjectId(options.studentId);
      if (options.studentIds && !options.studentIds.some((id) => id.equals(requested))) return { payments: [], pagination: { page: options.page, limit: options.limit, total: 0, pages: 0 } };
      filter.studentId = requested;
    }
    if (options.status) filter.status = options.status;
    const [payments, total] = await Promise.all([
      PaymentModel.find(filter).sort({ createdAt: -1 }).skip((options.page - 1) * options.limit).limit(options.limit).exec(),
      PaymentModel.countDocuments(filter).exec(),
    ]);
    return { payments, pagination: { page: options.page, limit: options.limit, total, pages: Math.ceil(total / options.limit) } };
  },
  studentHistory: (studentId: string) => PaymentModel.find({ studentId: new Types.ObjectId(studentId) }).sort({ createdAt: -1 }).exec(),
  setStatus: (id: string, status: PaymentStatus, source: "api" | "verification" | "webhook" | "refund", reason: string | null, paymentId?: string) => PaymentModel.findByIdAndUpdate(id, { $set: { status, failureReason: status === "failed" ? reason : null, ...(status === "success" ? { paidAt: new Date(), providerPaymentId: paymentId } : {}), ...(status === "refunded" ? { refundedAt: new Date() } : {}) }, $push: { history: { status, at: new Date(), reason, source } } }, { returnDocument: "after" }).exec(),
  markOnboardingInitiated: (id: string) => PaymentModel.findByIdAndUpdate(id, { $set: { onboardingInitiatedAt: new Date() } }).exec(),
  claimWebhook: async (eventId: string, eventType: string) => { try { return { event: await PaymentWebhookEventModel.create({ providerEventId: eventId, eventType, receivedAt: new Date() }), duplicate: false }; } catch (error) { if (error instanceof Error && "code" in error && error.code === 11000) return { event: await PaymentWebhookEventModel.findOne({ providerEventId: eventId }).exec(), duplicate: true }; throw error; } },
  completeWebhook: (eventId: string) => PaymentWebhookEventModel.findOneAndUpdate({ providerEventId: eventId }, { $set: { processedAt: new Date() } }).exec(),
};
