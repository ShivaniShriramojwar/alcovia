import { Router } from "express";

import { authenticate } from "../../middleware/authenticate.js";
import { authenticationRateLimiter } from "../../middleware/rateLimiter.js";
import { validate } from "../../middleware/validate.js";
import { authController } from "./auth.controller.js";
import { loginRequestSchema, sessionParamsSchema } from "./auth.validation.js";

export const authRouter = Router();

authRouter.post("/login", authenticationRateLimiter, validate(loginRequestSchema), authController.login);
authRouter.post("/refresh", authenticationRateLimiter, authController.refresh);
authRouter.post("/logout", authController.logout);
authRouter.get("/me", authenticate, authController.me);
authRouter.delete("/sessions", authenticate, authController.revokeAllSessions);
authRouter.delete("/sessions/:sessionId", authenticate, validate(sessionParamsSchema), authController.revokeSession);
