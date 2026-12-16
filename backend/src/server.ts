import type { Server } from "node:http";

import { app } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { connectRedis, disconnectRedis } from "./config/redis.js";
import { logger } from "./shared/logger/index.js";
import { closeNotificationRuntime, startNotificationRuntime } from "./queues/notification.runtime.js";
import { startAutomationEngine, stopAutomationEngine } from "./modules/automation/automation.module.js";
import { startEngagementEvents, stopEngagementEvents } from "./modules/engagement/engagement.module.js";
import { closeEngagementQueue, startEngagementQueue } from "./queues/engagement.queue.js";

let server: Server | undefined;
let shuttingDown = false;

const closeHttpServer = async (): Promise<void> => {
  if (!server) return;
  await new Promise<void>((resolve, reject) => {
    server?.close((error) => (error ? reject(error) : resolve()));
  });
};

export const shutdown = async (signal: string): Promise<void> => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Graceful shutdown started");

  try {
    await closeHttpServer();
    stopAutomationEngine();
    stopEngagementEvents();
    await closeEngagementQueue();
    await closeNotificationRuntime();
    await Promise.allSettled([disconnectDatabase(), disconnectRedis()]);
    logger.info("Graceful shutdown completed");
    process.exitCode = 0;
  } catch (error) {
    logger.error({ err: error }, "Graceful shutdown failed");
    process.exitCode = 1;
  }
};

export const startServer = async (): Promise<Server> => {
  await connectDatabase();
  await connectRedis();
  startAutomationEngine();
  startEngagementEvents();
  await startEngagementQueue();
  await startNotificationRuntime();
  server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, apiPrefix: env.API_PREFIX }, "Alcovia backend started");
  });
  return server;
};

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "Unhandled promise rejection");
  void shutdown("unhandledRejection");
});
process.on("uncaughtException", (error) => {
  logger.fatal({ err: error }, "Uncaught exception");
  void shutdown("uncaughtException");
});

void startServer().catch(async (error: unknown) => {
  logger.fatal({ err: error }, "Backend startup failed");
  await closeNotificationRuntime();
  await Promise.allSettled([disconnectDatabase(), disconnectRedis()]);
  process.exitCode = 1;
});
