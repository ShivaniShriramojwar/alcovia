
import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const validRequestId = /^[A-Za-z0-9._:-]{1,128}$/;

export const requestId = (request: Request, response: Response, next: NextFunction): void => {
  const suppliedRequestId = request.header("x-request-id")?.trim();
  request.id = suppliedRequestId && validRequestId.test(suppliedRequestId)
    ? suppliedRequestId
    : randomUUID();
  response.setHeader("x-request-id", request.id);
  next();
};
