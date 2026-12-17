import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import type { Request } from "express";
import helmet from "helmet";

import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { apiRateLimiter, identifyRateLimitUser } from "./middleware/rateLimiter.js";
import { requestId } from "./middleware/requestId.js";
import { apiRouter } from "./routes/index.js";
import { httpLogger } from "./shared/logger/logger.js";

export const app = express();

app.disable("x-powered-by");
app.use(requestId);
app.use(httpLogger);
app.use(helmet());
app.use(cors({
  origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
  credentials: true,
}));
app.use(express.json({
  limit: "1mb",
  verify: (request, _response, buffer) => {
    (request as Request).rawBody = Buffer.from(buffer);
  },
}));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(env.API_PREFIX, identifyRateLimitUser, apiRateLimiter, apiRouter);
app.use(notFound);
app.use(errorHandler);
