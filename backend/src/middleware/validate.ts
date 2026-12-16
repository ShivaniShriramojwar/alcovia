
import type { RequestHandler } from "express";
import { z } from "zod";

import { AppError, type ValidationDetail } from "../shared/errors/AppError.js";

const requestPartsSchema = z.object({
  body: z.unknown(),
  params: z.unknown(),
  query: z.unknown(),
});

export interface RequestValidationSchema {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

export interface ValidatedRequestData {
  body: unknown;
  params: unknown;
  query: unknown;
}

export const validate = (schemas: RequestValidationSchema): RequestHandler =>
  (request, response, next): void => {
    const schema = requestPartsSchema.extend({
      body: schemas.body ?? z.unknown(),
      params: schemas.params ?? z.unknown(),
      query: schemas.query ?? z.unknown(),
    });
    const result = schema.safeParse({
      body: request.body,
      params: request.params,
      query: request.query,
    });

    if (!result.success) {
      const details: ValidationDetail[] = result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
        code: issue.code,
      }));
      next(new AppError("Request validation failed", 400, "VALIDATION_ERROR", details));
      return;
    }

    response.locals.validated = result.data satisfies ValidatedRequestData;
    next();
  };
