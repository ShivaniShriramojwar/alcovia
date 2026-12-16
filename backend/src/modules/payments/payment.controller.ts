import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { paymentService } from "./payment.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; };
export const paymentController = {
  create: (async (_request, response) => { const { body } = response.locals.validated; response.status(201).json({ success: true, data: { payment: await paymentService.create(body) } }); }) satisfies RequestHandler,
  list: (async (request, response) => { const { query } = response.locals.validated; response.json({ success: true, data: await paymentService.list(auth(request), query) }); }) satisfies RequestHandler,
  get: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { payment: await paymentService.get(auth(request), params.paymentId) } }); }) satisfies RequestHandler,
  studentHistory: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { payments: await paymentService.studentHistory(auth(request), params.studentId) } }); }) satisfies RequestHandler,
  verify: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { payment: await paymentService.verify(params.paymentId, body.providerPaymentId, body.signature) } }); }) satisfies RequestHandler,
  simulateSuccess: (async (_request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { payment: await paymentService.simulateSuccess(params.paymentId) } }); }) satisfies RequestHandler,
  update: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { payment: await paymentService.updateStatus(params.paymentId, body.status, body.reason) } }); }) satisfies RequestHandler,
  refund: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { payment: await paymentService.refund(params.paymentId, body.reason) } }); }) satisfies RequestHandler,
  webhook: (async (request, response) => { const signature = request.get("x-razorpay-signature"); if (!signature || !request.rawBody) throw new AppError("Webhook signature is required", 400, "WEBHOOK_SIGNATURE_REQUIRED"); const result = await paymentService.webhook(request.rawBody, signature, request.body); response.json({ success: true, data: result }); }) satisfies RequestHandler,
};
