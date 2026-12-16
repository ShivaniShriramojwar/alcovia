import type { RequestHandler } from "express"; import { AppError } from "../../shared/errors/AppError.js"; import { questionService } from "./question.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; }; const params = (response: Parameters<RequestHandler>[1]) => response.locals.validated.params;
export const questionController = {
 listFlows: (async (_r, res) => res.json({ success: true, data: await questionService.listFlows(res.locals.validated.query) })) satisfies RequestHandler,
 list: (async (_r, res) => res.json({ success: true, data: await questionService.list(res.locals.validated.query) })) satisfies RequestHandler,
 create: (async (req, res) => res.status(201).json({ success: true, data: { question: await questionService.create({ ...res.locals.validated.body, createdBy: auth(req).userId }) } })) satisfies RequestHandler,
 get: (async (_r, res) => res.json({ success: true, data: { question: await questionService.get(params(res).id) } })) satisfies RequestHandler,
 update: (async (_r, res) => res.json({ success: true, data: { question: await questionService.update(params(res).id, res.locals.validated.body) } })) satisfies RequestHandler,
 archive: (async (_r, res) => res.json({ success: true, data: { question: await questionService.archive(params(res).id) } })) satisfies RequestHandler,
 createFlow: (async (req, res) => res.status(201).json({ success: true, data: { flow: await questionService.createFlow({ ...res.locals.validated.body, createdBy: auth(req).userId }) } })) satisfies RequestHandler,
 getFlow: (async (_req, res) => res.json({ success: true, data: { flow: await questionService.getFlow(params(res).id) } })) satisfies RequestHandler,
 updateFlow: (async (_r, res) => res.json({ success: true, data: { flow: await questionService.updateFlow(params(res).id, res.locals.validated.body) } })) satisfies RequestHandler,
 publishFlow: (async (_r, res) => res.json({ success: true, data: { flow: await questionService.publishFlow(params(res).id) } })) satisfies RequestHandler,
 start: (async (req, res) => res.status(201).json({ success: true, data: { session: await questionService.start(auth(req), res.locals.validated.body.studentId, res.locals.validated.body.flowKey) } })) satisfies RequestHandler,
 current: (async (req, res) => res.json({ success: true, data: await questionService.current(auth(req), params(res).id) })) satisfies RequestHandler,
 answer: (async (req, res) => res.json({ success: true, data: { session: await questionService.answer(auth(req), params(res).id, res.locals.validated.body.answer) } })) satisfies RequestHandler,
 skip: (async (req, res) => res.json({ success: true, data: { session: await questionService.skip(auth(req), params(res).id) } })) satisfies RequestHandler,
 responses: (async (req, res) => res.json({ success: true, data: { responses: await questionService.responses(auth(req), params(res).id) } })) satisfies RequestHandler,
 stats: (async (_req, res) => res.json({ success: true, data: await questionService.stats(params(res).id) })) satisfies RequestHandler,
};
