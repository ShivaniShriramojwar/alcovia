
import type { ErrorRequestHandler } from "express";
import jsonwebtoken from "jsonwebtoken";
import mongoose from "mongoose";
import { ZodError } from "zod";

import { env } from "../config/env.js";
import { AppError } from "../shared/errors/AppError.js";

interface MongoDuplicateKeyError extends Error {
  code: 11000;
  keyValue?: Record<string, unknown>;
}

interface BodyParserError extends SyntaxError {
  status: 400;
  type: "entity.parse.failed";
}

const isDuplicateKeyError = (error: unknown): error is MongoDuplicateKeyError =>
  error instanceof Error && "code" in error && error.code === 11000;

const isBodyParserError = (error: unknown): error is BodyParserError =>
  error instanceof SyntaxError &&
  "status" in error && error.status === 400 &&
  "type" in error && error.type === "entity.parse.failed";

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
  let appError: AppError;

  if (error instanceof AppError) {
    appError = error;
  } else if (error instanceof ZodError) {
    appError = new AppError(
      "Request validation failed",
      400,
      "VALIDATION_ERROR",
      error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message, code: issue.code })),
    );
  } else if (isBodyParserError(error)) {
    appError = new AppError("Request body contains invalid JSON", 400, "INVALID_JSON");
  } else if (error instanceof mongoose.Error.ValidationError) {
    appError = new AppError(
      "Database validation failed",
      400,
      "DATABASE_VALIDATION_ERROR",
      Object.values(error.errors).map((validationError) => ({
        path: validationError.path,
        message: validationError.message,
        code: validationError.kind,
      })),
    );
  } else if (error instanceof mongoose.Error.CastError) {
    appError = new AppError("Invalid resource identifier", 400, "INVALID_IDENTIFIER");
  } else if (isDuplicateKeyError(error)) {
    appError = new AppError(
      "A resource with this value already exists",
      409,
      "DUPLICATE_RESOURCE",
      Object.keys(error.keyValue ?? {}).map((path) => ({
        path,
        message: `${path} must be unique`,
        code: "duplicate",
      })),
    );
  } else if (error instanceof jsonwebtoken.TokenExpiredError) {
    appError = new AppError("Authentication token has expired", 401, "TOKEN_EXPIRED");
  } else if (error instanceof jsonwebtoken.JsonWebTokenError) {
    appError = new AppError("Authentication token is invalid", 401, "INVALID_TOKEN");
  } else {
    appError = new AppError("An unexpected error occurred", 500, "INTERNAL_SERVER_ERROR", undefined, false);
  }

  const logContext = { err: error, requestId: request.id, code: appError.code };
  if (appError.statusCode >= 500) {
    request.log.error(logContext, "Request failed");
  } else {
    request.log.warn(logContext, "Request rejected");
  }

  response.status(appError.statusCode).json({
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details === undefined ? {} : { details: appError.details }),
      ...(env.NODE_ENV !== "production" && !appError.isOperational && error instanceof Error
        ? { stack: error.stack }
        : {}),
    },
    requestId: request.id,
  });
};
