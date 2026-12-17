import type { Request, Response } from "express";
import { rateLimit } from "express-rate-limit";

import { env } from "../config/env.js";

const rateLimitHandler = (request: Request, response: Response): void => {
  response.status(429).json({
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests. Please try again later.",
    },
    requestId: request.id,
  });
};

const commonOptions = {
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  handler: rateLimitHandler,
};

// The default in-memory store is suitable for initial single-instance development.
// Multiple API instances must use a shared Redis-backed rate-limit store.
export const apiRateLimiter = rateLimit({
  ...commonOptions,
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  skip: (request) =>
    env.NODE_ENV === "development" || request.path === "/health",
});

export const authenticationRateLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1_000,
  // Keep production login protection strict even if a deployment accidentally
  // supplies a more permissive development value.
  limit: env.NODE_ENV === "production" ? 20 : env.AUTH_RATE_LIMIT_MAX,
  skip: () => env.NODE_ENV === "development",
});
