import { Types } from "mongoose";
import { AppError } from "../../shared/errors/AppError.js";
import { ROLES } from "../../shared/constants/roles.js";
import type { AuthenticationContext } from "../auth/auth.types.js";
import { croRepository } from "../cros/cro.repository.js";
import { onboardingService } from "../onboarding/onboarding.service.js";
import { assertCanAccessStudent } from "../students/student.policy.js";
import { studentRepository } from "../students/student.repository.js";
import { paymentRepository } from "./payment.repository.js";
import { paymentProvider, razorpayAdapter } from "./payment.provider.js";
import type { PaymentMethod, PaymentStatus } from "./payment.types.js";
import { domainEvents } from "../../shared/events/domain-events.js";
import { env } from "../../config/env.js";
import { notificationService } from "../notifications/notification.service.js";

const initiateOnce = async (payment: NonNullable<Awaited<ReturnType<typeof paymentRepository.findById>>>) => {
  if (payment.onboardingInitiatedAt) return;
  await onboardingService.initiate({ studentId: payment.studentId.toString(), sourceType: "payment", sourceId: payment._id.toString(), idempotencyKey: `payment:${payment._id}` });
  await paymentRepository.markOnboardingInitiated(payment._id.toString());
};
const succeed = async (payment: NonNullable<Awaited<ReturnType<typeof paymentRepository.findById>>>, paymentId: string, source: "verification" | "webhook") => {
  if (payment.status === "success") { await initiateOnce(payment); return payment; }
  const updated = await paymentRepository.setStatus(payment._id.toString(), "success", source, null, paymentId);
  if (!updated) throw new AppError("Payment was not found", 404, "PAYMENT_NOT_FOUND");
  await initiateOnce(updated); domainEvents.publish({ id: `payment-completed:${updated._id}`, type: "PAYMENT_COMPLETED", studentId: updated.studentId.toString(), occurredAt: new Date(), data: { paymentStatus: "success", onboardingStage: "payment_completed" } }); await notificationService.createBusinessEvent({ studentId: updated.studentId.toString(), eventType: "PAYMENT_COMPLETED", eventId: `payment-completed:${updated._id}` }); return updated;
};
export const paymentService = {
  async create(input: { studentId: string; amount: number; paymentMethod: PaymentMethod; idempotencyKey: string }) {
    const existing = await paymentRepository.findByIdempotencyKey(input.idempotencyKey); if (existing) return existing;
    if (!(await studentRepository.findById(input.studentId))) throw new AppError("Student was not found", 404, "STUDENT_NOT_FOUND");
    const order = await paymentProvider.createOrder(input.amount, "INR", input.idempotencyKey);
    const created = await paymentRepository.create({ ...input, provider: paymentProvider.name, isSimulated: paymentProvider.isSimulated, providerOrderId: order.orderId }); domainEvents.publish({ id: `payment-pending:${created._id}`, type: "PAYMENT_PENDING", studentId: created.studentId.toString(), occurredAt: new Date(), data: { paymentStatus: "pending" } }); return created;
  },
  async list(auth: AuthenticationContext, options: { page: number; limit: number; status?: PaymentStatus; studentId?: string }) { if (auth.role === ROLES.ADMIN) return paymentRepository.list(options); if (auth.role === ROLES.CRO) { const cro = await croRepository.findByUserId(auth.userId); const students = cro ? await croRepository.assignedStudents(cro._id.toString()) : []; return paymentRepository.list({ ...options, studentIds: students.map((student) => student._id) }); } throw new AppError("You do not have permission to list payments", 403, "FORBIDDEN"); },
  async get(auth: AuthenticationContext, id: string) { const payment = await paymentRepository.findById(id); if (!payment) throw new AppError("Payment was not found", 404, "PAYMENT_NOT_FOUND"); await assertCanAccessStudent(auth, payment.studentId.toString()); return payment; },
  async studentHistory(auth: AuthenticationContext, studentId: string) { await assertCanAccessStudent(auth, studentId); return paymentRepository.studentHistory(studentId); },
  async verify(id: string, paymentId: string, signature: string) { if (env.PAYMENT_PROVIDER !== "razorpay") throw new AppError("Razorpay verification is unavailable while PAYMENT_PROVIDER=mock; use the simulation endpoint", 409, "PAYMENT_PROVIDER_MOCK"); const payment = await paymentRepository.findById(id); if (!payment) throw new AppError("Payment was not found", 404, "PAYMENT_NOT_FOUND"); if (!razorpayAdapter.verifyPayment(payment.providerOrderId, paymentId, signature)) throw new AppError("Payment signature is invalid", 400, "INVALID_PAYMENT_SIGNATURE"); return succeed(payment, paymentId, "verification"); },
  async simulateSuccess(id: string) { if (env.PAYMENT_PROVIDER !== "mock") throw new AppError("Simulated payment completion is available only while PAYMENT_PROVIDER=mock", 403, "SIMULATION_DISABLED"); const payment = await paymentRepository.findById(id); if (!payment) throw new AppError("Payment was not found", 404, "PAYMENT_NOT_FOUND"); return succeed(payment, `mock_payment_${payment._id}`, "verification"); },
  async updateStatus(id: string, status: PaymentStatus, reason: string | null) { const payment = await paymentRepository.findById(id); if (!payment) throw new AppError("Payment was not found", 404, "PAYMENT_NOT_FOUND"); if (status === "success") throw new AppError("Successful payments require provider verification", 400, "PAYMENT_VERIFICATION_REQUIRED"); return paymentRepository.setStatus(id, status, "api", reason); },
  async refund(id: string, reason: string) { const payment = await paymentRepository.findById(id); if (!payment) throw new AppError("Payment was not found", 404, "PAYMENT_NOT_FOUND"); if (payment.status !== "success") throw new AppError("Only successful payments can be refunded", 409, "PAYMENT_NOT_REFUNDABLE"); return paymentRepository.setStatus(id, "refunded", "refund", reason); },
  async webhook(rawBody: Buffer, signature: string, body: { id: string; event: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string; error_description?: string } } } }) {
    if (env.PAYMENT_PROVIDER !== "razorpay") throw new AppError("Razorpay webhooks are unavailable while PAYMENT_PROVIDER=mock", 409, "PAYMENT_PROVIDER_MOCK");
    if (!razorpayAdapter.verifyWebhook(rawBody, signature)) throw new AppError("Webhook signature is invalid", 400, "INVALID_WEBHOOK_SIGNATURE");
    const claim = await paymentRepository.claimWebhook(body.id, body.event); if (claim.duplicate) return { duplicate: true };
    const entity = body.payload?.payment?.entity; const payment = entity?.order_id ? await paymentRepository.findByOrderId(entity.order_id) : null;
    if (payment && entity?.status === "captured" && entity.id) await succeed(payment, entity.id, "webhook");
    if (payment && entity?.status === "failed") await paymentRepository.setStatus(payment._id.toString(), "failed", "webhook", entity.error_description ?? "Provider reported failure");
    await paymentRepository.completeWebhook(body.id); return { duplicate: false };
  },
};
