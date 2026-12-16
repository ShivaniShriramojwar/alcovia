
import type { RequestHandler } from "express";

import { authRepository } from "../modules/auth/auth.repository.js";
import { authService } from "../modules/auth/auth.service.js";
import { AppError } from "../shared/errors/AppError.js";

export const authenticate: RequestHandler = async (request, _response, next) => {
  const authorization = request.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    next(new AppError("A Bearer access token is required", 401, "AUTHENTICATION_REQUIRED"));
    return;
  }

  const token = authorization.slice("Bearer ".length).trim();
  if (!token) {
    next(new AppError("A Bearer access token is required", 401, "AUTHENTICATION_REQUIRED"));
    return;
  }

  try {
    const claims = authService.verifyAccessToken(token);
    const user = await authRepository.findUserById(claims.sub);
    if (!user) throw new AppError("Authenticated user no longer exists", 401, "USER_NOT_FOUND");
    if (!user.isActive) throw new AppError("This account is inactive", 403, "ACCOUNT_INACTIVE");

    request.auth = { userId: user._id.toString(), role: user.role, sessionId: claims.sid };
    next();
  } catch (error) {
    next(error);
  }
};
