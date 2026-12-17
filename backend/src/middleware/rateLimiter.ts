import type { NextFunction, Request, Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import type { Store } from "express-rate-limit";

import { env } from "../config/env.js";
import { redis } from "../config/redis.js";
import { authService } from "../modules/auth/auth.service.js";

class RedisRateLimitStore implements Store {
  public readonly localKeys = false;
  private windowMs = 60_000;
  public constructor(public readonly prefix: string) {}
  init(options: { windowMs: number }): void { this.windowMs = options.windowMs; }
  async increment(key: string) {
    const result = await redis.eval("local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); end; return {count, redis.call('PTTL', KEYS[1])}", 1, `${this.prefix}:${key}`, this.windowMs) as [number, number];
    return { totalHits: result[0], resetTime: new Date(Date.now() + Math.max(result[1], 0)) };
  }
  async decrement(key: string): Promise<void> { await redis.decr(`${this.prefix}:${key}`); }
  async resetKey(key: string): Promise<void> { await redis.del(`${this.prefix}:${key}`); }
}

const retrySeconds = (request: Request): number => {
  const resetTime = (request as Request & { rateLimit?: { resetTime?: Date } }).rateLimit?.resetTime;
  return Math.max(1, Math.ceil(((resetTime?.getTime() ?? Date.now()) - Date.now()) / 1000));
};

const rateLimitHandler = (request: Request, response: Response): void => {
  const seconds = retrySeconds(request);
  response.setHeader("Retry-After", String(seconds));
  response.status(429).json({
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests. Please try again later.",
    },
    retryAfterSeconds: seconds,
    requestId: request.id,
  });
};

const loginRateLimitHandler = (request: Request, response: Response): void => {
  const seconds = retrySeconds(request);
  response.setHeader("Retry-After", String(seconds));
  response.status(429).json({ success: false, error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many login attempts. Please try again later." }, retryAfterSeconds: seconds, requestId: request.id });
};

const commonOptions = {
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  handler: rateLimitHandler,
};

export const apiRateLimiter = rateLimit({
  ...commonOptions,
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  keyGenerator: (request) => (request as Request & { rateLimitUserId?: string }).rateLimitUserId ? `user:${(request as Request & { rateLimitUserId?: string }).rateLimitUserId}` : `ip:${ipKeyGenerator(request.ip ?? "")}`,
  skip: (request) => request.path === "/health",
  store: new RedisRateLimitStore("alcovia:ratelimit:api"),
});

export const authenticationRateLimiter = rateLimit({
  ...commonOptions,
  handler: loginRateLimitHandler,
  windowMs: 15 * 60 * 1_000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  keyGenerator: (request) => `login:${String(request.body?.email ?? "").trim().toLowerCase() || "unknown"}:${ipKeyGenerator(request.ip ?? "")}`,
  store: new RedisRateLimitStore("alcovia:ratelimit:login"),
});

export const identifyRateLimitUser = (request: Request, _response: Response, next: NextFunction): void => {
  const authorization = request.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    try { (request as Request & { rateLimitUserId?: string }).rateLimitUserId = authService.verifyAccessToken(authorization.slice(7).trim()).sub; } catch { /* public/IP key */ }
  }
  next();
};
