import pino from "pino";
import { pinoHttp } from "pino-http";

import { env } from "../../config/env.js";

const redactedPaths = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers.set-cookie",
  "req.body.password",
  "req.body.currentPassword",
  "req.body.newPassword",
  "req.body.token",
  "req.body.accessToken",
  "req.body.refreshToken",
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
] as const;

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: { paths: [...redactedPaths], censor: "[REDACTED]" },
  ...(env.NODE_ENV === "development"
    ? {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, singleLine: true, translateTime: "SYS:standard" },
        },
      }
    : {}),
});

const safeRequestUrl = (url: string | undefined): string =>
  (url ?? "").replace(/(\/onboarding\/parent\/)[^/?]+/g, "$1[REDACTED]");

export const httpLogger = pinoHttp({
  logger,
  serializers: {
    req: (request) => ({
      id: request.id,
      method: request.method,
      url: safeRequestUrl(request.url),
      query: request.query,
      params: request.params,
      headers: request.headers,
      remoteAddress: request.remoteAddress,
      remotePort: request.remotePort,
    }),
  },
  genReqId: (request) => request.id,
  customProps: (request) => ({ requestId: request.id }),
  customLogLevel: (_request, response, error) => {
    if (error || response.statusCode >= 500) return "error";
    if (response.statusCode >= 400) return "warn";
    return "info";
  },
  customSuccessMessage: (request, response) =>
    `${request.method ?? "UNKNOWN"} ${safeRequestUrl(request.url)} completed with ${response.statusCode}`,
  customErrorMessage: (request, response) =>
    `${request.method ?? "UNKNOWN"} ${safeRequestUrl(request.url)} failed with ${response.statusCode}`,
});
