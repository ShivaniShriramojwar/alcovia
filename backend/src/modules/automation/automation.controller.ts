import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { automationService } from "./automation.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; };
const action = (method: "activate" | "pause" | "resume" | "cancel") => (async (request, response) => { response.json({ success: true, data: { automation: await automationService[method](response.locals.validated.params.id) } }); }) satisfies RequestHandler;
export const automationController = {
  list: (async (_request, response) => response.json({ success: true, data: { automations: await automationService.list() } })) satisfies RequestHandler,
  create: (async (request, response) => { const user = auth(request); response.status(201).json({ success: true, data: { automation: await automationService.create({ ...response.locals.validated.body, createdBy: user.userId }) } }); }) satisfies RequestHandler,
  get: (async (_request, response) => response.json({ success: true, data: { automation: await automationService.get(response.locals.validated.params.id) } })) satisfies RequestHandler,
  update: (async (_request, response) => response.json({ success: true, data: { automation: await automationService.update(response.locals.validated.params.id, response.locals.validated.body) } })) satisfies RequestHandler,
  activate: action("activate"), pause: action("pause"), resume: action("resume"), cancel: action("cancel"),
  executions: (async (request, response) => response.json({ success: true, data: { executions: await automationService.executions(auth(request), response.locals.validated.params.id) } })) satisfies RequestHandler,
  simulate: (async (_request, response) => response.json({ success: true, data: await automationService.simulate(response.locals.validated.params.id, response.locals.validated.body) })) satisfies RequestHandler,
};
