import type { RequestHandler } from "express";
import { AppError } from "../../shared/errors/AppError.js";
import { studentService } from "../students/student.service.js";
import { croService } from "./cro.service.js";
const auth = (request: Parameters<RequestHandler>[0]) => { if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"); return request.auth; };
export const croController = {
  me: (async (request, response) => response.json({ success: true, data: { cro: await croService.me(auth(request)) } })) satisfies RequestHandler,
  create: (async (_request, response) => { const { body } = response.locals.validated; response.status(201).json({ success: true, data: { cro: await croService.create(body) } }); }) satisfies RequestHandler,
  list: (async (_request, response) => response.json({ success: true, data: { cros: await croService.list() } })) satisfies RequestHandler,
  get: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { cro: await croService.get(auth(request), params.croId) } }); }) satisfies RequestHandler,
  update: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { cro: await croService.update(params.croId, body) } }); }) satisfies RequestHandler,
  active: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { cro: await croService.setActive(params.croId, body.isActive) } }); }) satisfies RequestHandler,
  students: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { students: await croService.assignedStudents(auth(request), params.croId) } }); }) satisfies RequestHandler,
  assign: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { student: await studentService.assignCro(params.studentId, params.croId, auth(request).userId) } }); }) satisfies RequestHandler,
  workload: (async (_request, response) => response.json({ success: true, data: { workload: await croService.workload() } })) satisfies RequestHandler,
};
