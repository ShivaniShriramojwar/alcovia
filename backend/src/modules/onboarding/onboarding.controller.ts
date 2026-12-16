import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { onboardingService } from "./onboarding.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; };
export const onboardingController = {
  list: (async (request, response) => { const { query } = response.locals.validated; response.json({ success: true, data: await onboardingService.list(auth(request), query) }); }) satisfies RequestHandler,
  get: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { onboarding: await onboardingService.get(auth(request), params.onboardingId) } }); }) satisfies RequestHandler,
  getByStudent: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { onboarding: await onboardingService.getByStudent(auth(request), params.studentId) } }); }) satisfies RequestHandler,
  transition: (async (request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { onboarding: await onboardingService.transition(params.onboardingId, body.stage, auth(request).userId, body.reason, body.manual) } }); }) satisfies RequestHandler,
  createLink: (async (request, response) => { const { params, body } = response.locals.validated; const link = await onboardingService.createParentLink(params.studentId, auth(request).userId, body.expiresInHours); response.status(201).json({ success: true, data: link }); }) satisfies RequestHandler,
  validateLink: (async (_request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: await onboardingService.validateParentLink(params.token) }); }) satisfies RequestHandler,
  submitParent: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: await onboardingService.submitParentForm(params.token, body) }); }) satisfies RequestHandler,
};
