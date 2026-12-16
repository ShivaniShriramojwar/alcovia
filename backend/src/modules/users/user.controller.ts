import type { RequestHandler } from "express";
import { userService } from "./user.service.js";
export const userController = {
  list: (async (_request, response) => { const { query } = response.locals.validated; response.json({ success: true, data: await userService.list(query) }); }) satisfies RequestHandler,
  get: (async (_request, response) => { const { params } = response.locals.validated; response.json({ success: true, data: { user: await userService.get(params.userId) } }); }) satisfies RequestHandler,
  update: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { user: await userService.update(params.userId, body) } }); }) satisfies RequestHandler,
  active: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { user: await userService.setActive(params.userId, body.isActive) } }); }) satisfies RequestHandler,
  role: (async (_request, response) => { const { params, body } = response.locals.validated; response.json({ success: true, data: { user: await userService.setRole(params.userId, body.role) } }); }) satisfies RequestHandler,
};
