
import { Router } from "express";

import { isDatabaseReady } from "../config/database.js";
import { isRedisReady } from "../config/redis.js";
import { authRouter } from "../modules/auth/auth.module.js";
import { croRouter } from "../modules/cros/cro.module.js";
import { parentRouter } from "../modules/parents/parent.module.js";
import { studentRouter } from "../modules/students/student.module.js";
import { userRouter } from "../modules/users/user.module.js";
import { onboardingRouter } from "../modules/onboarding/onboarding.module.js";
import { paymentRouter } from "../modules/payments/payment.module.js";
import { trialRouter } from "../modules/trials/trial.module.js";
import { notificationRouter } from "../modules/notifications/notification.module.js";
import { automationRouter } from "../modules/automation/automation.module.js";
import { questionRouter } from "../modules/questions/question.module.js";
import { engagementRouter } from "../modules/engagement/engagement.module.js";
import { mentorSessionRouter } from "../modules/engagement/mentor-session.routes.js";
import { simulationRouter } from "../modules/simulation/simulation.module.js";

export const apiRouter = Router();

apiRouter.get("/health", (_request, response) => {
  const services = {
    mongodb: isDatabaseReady() ? "up" : "down",
    redis: isRedisReady() ? "up" : "down",
  } as const;
  const healthy = services.mongodb === "up" && services.redis === "up";

  response.status(healthy ? 200 : 503).json({
    success: healthy,
    status: healthy ? "ok" : "degraded",
    services,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/students", studentRouter);
apiRouter.use("/parents", parentRouter);
apiRouter.use("/cros", croRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/payments", paymentRouter);
apiRouter.use("/trials", trialRouter);
apiRouter.use("/onboarding", onboardingRouter);
apiRouter.use("/notifications", notificationRouter);
apiRouter.use("/automations", automationRouter);
apiRouter.use("/questions", questionRouter);
apiRouter.use("/engagement", engagementRouter);
apiRouter.use("/mentor-sessions", mentorSessionRouter);
apiRouter.use("/simulation", simulationRouter);
