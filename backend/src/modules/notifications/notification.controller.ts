import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { notificationService } from "./notification.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; };
export const notificationController = {
  list: (async (request, response) => { const { query } = response.locals.validated; response.json({ success: true, data: await notificationService.list(auth(request), query) }); }) satisfies RequestHandler,
  unreadCount: (async (request, response) => { response.json({ success: true, data: { count: await notificationService.unreadCount(auth(request)) } }); }) satisfies RequestHandler,
  markRead: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { notification: await notificationService.markRead(auth(request), params.notificationId) } }); }) satisfies RequestHandler,
  markAllRead: (async (request, response) => { response.json({ success: true, data: await notificationService.markAllRead(auth(request)) }); }) satisfies RequestHandler,
  get: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { notification: await notificationService.get(auth(request), params.notificationId) } }); }) satisfies RequestHandler,
  attempts: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { attempts: await notificationService.attempts(auth(request), params.notificationId) } }); }) satisfies RequestHandler,
  studentHistory: (async (request, response) => { const { params, query } = response.locals.validated; response.json({ success: true, data: await notificationService.studentHistory(auth(request), params.studentId, query.page, query.limit) }); }) satisfies RequestHandler,
  retry: (async (request, response) => { const { params } = response.locals.validated; response.status(202).json({ success: true, data: { notification: await notificationService.retry(auth(request), params.notificationId) } }); }) satisfies RequestHandler,
};
