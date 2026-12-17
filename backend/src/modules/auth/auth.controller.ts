import type { CookieOptions, Request, RequestHandler, Response } from "express";

import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/AppError.js";
import { authService } from "./auth.service.js";
import type { SessionMetadata } from "./auth.types.js";
import type { LoginBody, SessionParams } from "./auth.validation.js";

const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  path: `${env.API_PREFIX}/auth`,
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1_000,
};

const getRefreshToken = (request: Request): string | undefined => {
  const cookies = request.cookies as Record<string, unknown>;
  const token = cookies[env.REFRESH_COOKIE_NAME];
  return typeof token === "string" && token.length > 0 ? token : undefined;
};

const setRefreshCookie = (response: Response, token: string): void => {
  response.cookie(env.REFRESH_COOKIE_NAME, token, refreshCookieOptions);
};

const clearRefreshCookie = (response: Response): void => {
  response.clearCookie(env.REFRESH_COOKIE_NAME, refreshCookieOptions);
};

const sessionMetadata = (request: Request): SessionMetadata => {
  const userAgent = request.get("user-agent");
  return {
    ...(request.ip === undefined ? {} : { ipAddress: request.ip }),
    ...(userAgent === undefined ? {} : { userAgent }),
  };
};

export const authController = {
  login: (async (request, response) => {
    const { body } = response.locals.validated as { body: LoginBody };
    const result = await authService.login({ ...body, ...sessionMetadata(request) });
    setRefreshCookie(response, result.refreshToken);
    response.status(200).json({ success: true, data: { accessToken: result.accessToken, user: result.user } });
  }) satisfies RequestHandler,

  refresh: (async (request, response) => {
    const refreshToken = getRefreshToken(request);
    if (!refreshToken) throw new AppError("Refresh token is required", 401, "REFRESH_TOKEN_REQUIRED");
    const result = await authService.refresh(refreshToken, sessionMetadata(request));
    setRefreshCookie(response, result.refreshToken);
    response.status(200).json({ success: true, data: { accessToken: result.accessToken, user: result.user } });
  }) satisfies RequestHandler,

  logout: (async (request, response) => {
    await authService.logout(getRefreshToken(request));
    clearRefreshCookie(response);
    response.status(204).send();
  }) satisfies RequestHandler,

  me: (async (request, response) => {
    if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED");
    const user = await authService.getCurrentUser(request.auth.userId);
    response.status(200).json({ success: true, data: { user } });
  }) satisfies RequestHandler,

  revokeSession: (async (request, response) => {
    if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED");
    const { params } = response.locals.validated as { params: SessionParams };
    await authService.revokeSession(request.auth.userId, params.sessionId);
    response.status(204).send();
  }) satisfies RequestHandler,

  revokeAllSessions: (async (request, response) => {
    if (!request.auth) throw new AppError("Authentication is required", 401, "AUTHENTICATION_REQUIRED");
    await authService.revokeAllSessions(request.auth.userId);
    clearRefreshCookie(response);
    response.status(204).send();
  }) satisfies RequestHandler,
};
