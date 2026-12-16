import mongoose from "mongoose";

import { logger } from "../shared/logger/index.js";
import { env } from "./env.js";

mongoose.connection.on("connected", () => logger.info("MongoDB connected"));
mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
mongoose.connection.on("error", (error) => logger.error({ err: error }, "MongoDB connection error"));

export const connectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
};

export const disconnectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.disconnect();
  logger.info("MongoDB connection closed gracefully");
};

export const isDatabaseReady = (): boolean => mongoose.connection.readyState === 1;
