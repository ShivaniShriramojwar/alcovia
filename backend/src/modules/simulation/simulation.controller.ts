import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { simulationService } from "./simulation.service.js";
const user = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth.userId; };
export const simulationController = {
  status: (async (_req, res) => res.json({ success: true, data: await simulationService.status() })) satisfies RequestHandler,
  history: (async (_req, res) => res.json({ success: true, data: await simulationService.history() })) satisfies RequestHandler,
  start: (async (req, res) => res.status(201).json({ success: true, data: await simulationService.start(user(req), res.locals.validated.body.studentId, res.locals.validated.body.at) })) satisfies RequestHandler,
  advance: (async (_req, res) => res.json({ success: true, data: await simulationService.advance(res.locals.validated.body.hours) })) satisfies RequestHandler,
  pause: (async (_req, res) => res.json({ success: true, data: await simulationService.pause() })) satisfies RequestHandler,
  resume: (async (_req, res) => res.json({ success: true, data: await simulationService.resume() })) satisfies RequestHandler,
  reset: (async (_req, res) => res.json({ success: true, data: await simulationService.reset() })) satisfies RequestHandler,
};
