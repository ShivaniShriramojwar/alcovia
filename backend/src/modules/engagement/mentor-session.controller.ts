import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { mentorSessionService } from "./mentor-session.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; };
export const mentorSessionController = { create: (async (req, res) => res.status(201).json({ success: true, data: { session: await mentorSessionService.create(auth(req), res.locals.validated.body) } })) satisfies RequestHandler, list: (async (req, res) => res.json({ success: true, data: await mentorSessionService.list(auth(req), res.locals.validated.query) })) satisfies RequestHandler, update: (async (req, res) => res.json({ success: true, data: { session: await mentorSessionService.update(auth(req), res.locals.validated.params.id, res.locals.validated.body.status) } })) satisfies RequestHandler };
