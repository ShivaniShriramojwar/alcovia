import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { trialService } from "./trial.service.js";
const userId = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth.userId; };
export const trialController = {
  create: (async (request, response) => { const { body } = response.locals.validated; response.status(201).json({ success: true, data: { trial: await trialService.create(body, userId(request)) } }); }) satisfies RequestHandler,
  list: (async (_request, response) => response.json({ success: true, data: { trials: await trialService.list() } })) satisfies RequestHandler,
  studentHistory: (async (_request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { trials: await trialService.studentHistory(params.studentId) } }); }) satisfies RequestHandler,
  get: (async (_request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { trial: await trialService.get(params.trialId) } }); }) satisfies RequestHandler,
  activate: (async (_request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { trial: await trialService.activate(params.trialId) } }); }) satisfies RequestHandler,
  extend: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { trial: await trialService.extend(params.trialId, body.days) } }); }) satisfies RequestHandler,
  cancel: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { trial: await trialService.cancel(params.trialId, body.reason) } }); }) satisfies RequestHandler,
};
