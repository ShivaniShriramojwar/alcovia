import type { RequestHandler } from "express";

import { AppError } from "../../shared/errors/AppError.js";
import { parentService } from "./parent.service.js";

const auth = (request: Parameters<RequestHandler>[0]) => {
  if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED");
  return request.auth;
};
export const parentController = {
  list: (async (_request, response) => { const { query } = response.locals.validated; response.json({ success: true, data: await parentService.list(query) }); }) satisfies RequestHandler,
  create: (async (_request, response) => { const { body } = response.locals.validated; response.status(201).json({ success: true, data: { parent: await parentService.create(body) } }); }) satisfies RequestHandler,
  me: (async (request, response) => response.json({ success: true, data: { parent: await parentService.me(auth(request)) } })) satisfies RequestHandler,
  get: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { parent: await parentService.get(auth(request), params.parentId) } }); }) satisfies RequestHandler,
  update: (async (request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { parent: await parentService.update(auth(request), params.parentId, body) } }); }) satisfies RequestHandler,
  children: (async (request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { students: await parentService.getChildren(auth(request), params.parentId) } }); }) satisfies RequestHandler,
  associate: (async (_request, response) => { const { params, body } = response.locals.validated; response.status(201).json({ success: true, data: { guardian: await parentService.associate(params.parentId, params.studentId, body.relationship, body.isPrimary) } }); }) satisfies RequestHandler,
  remove: (async (_request, response) => { const { params } = response.locals.validated; await parentService.removeAssociation(params.parentId, params.studentId); response.status(204).send(); }) satisfies RequestHandler,
};
