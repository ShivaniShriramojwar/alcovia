
import type { RequestHandler } from "express";

import type { Role } from "../shared/constants/roles.js";
import { AppError } from "../shared/errors/AppError.js";

export const authorize = (...allowedRoles: readonly Role[]): RequestHandler =>
  (request, _response, next): void => {
    if (!request.auth) {
      next(new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED"));
      return;
    }
    if (!allowedRoles.includes(request.auth.role)) {
      next(new AppError("You do not have permission to access this resource", 403, "FORBIDDEN"));
      return;
    }
    next();
  };
