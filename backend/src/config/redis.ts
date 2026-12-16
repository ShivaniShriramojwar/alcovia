import { Redis } from "ioredis";

import { logger } from "../shared/logger/index.js";
import { env } from "./env.js";

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: null,
});

redis.on("connect", () => logger.info("Redis connection established"));
redis.on("ready", () => logger.info("Redis is ready"));
redis.on("reconnecting", (delay: number) => logger.warn({ delay }, "Redis reconnecting"));
redis.on("error", (error: Error) => logger.error({ err: error }, "Redis connection error"));
redis.on("close", () => logger.warn("Redis connection closed"));

export const connectRedis = async (): Promise<void> => {
  if (redis.status === "ready") return;
  if (redis.status === "wait") await redis.connect();
  await redis.ping();
};

export const disconnectRedis = async (): Promise<void> => {
  if (redis.status === "end") return;
  await redis.quit();
  logger.info("Redis connection closed gracefully");
};

export const isRedisReady = (): boolean => redis.status === "ready";
