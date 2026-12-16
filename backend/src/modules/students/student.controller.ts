import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { studentService } from "./student.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; };
export const studentController = {
  create: (async (_request, response) => { const { body } = response.locals.validated; response.status(201).json({ success: true, data: { student: await studentService.create(body) } }); }) satisfies RequestHandler,
  list: (async (request, response) => { const { query } = response.locals.validated; const data = await studentService.list(auth(request), { ...query, sort: query.sort === "asc" ? 1 : -1 }); response.json({ success: true, data }); }) satisfies RequestHandler,
  get: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { student: await studentService.get(auth(request), params.studentId) } }); }) satisfies RequestHandler,
  update: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { student: await studentService.update(params.studentId, body) } }); }) satisfies RequestHandler,
  parents: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { parents: await studentService.parents(auth(request), params.studentId) } }); }) satisfies RequestHandler,
  cro: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { cro: await studentService.assignedCro(auth(request), params.studentId) } }); }) satisfies RequestHandler,
  assignCro: (async (request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { student: await studentService.assignCro(params.studentId, body.croId, auth(request).userId) } }); }) satisfies RequestHandler,
};
