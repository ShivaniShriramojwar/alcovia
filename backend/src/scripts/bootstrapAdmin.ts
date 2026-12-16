import bcrypt from "bcrypt";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { UserModel } from "../modules/users/user.model.js";
import { ROLES } from "../shared/constants/roles.js";
import { logger } from "../shared/logger/logger.js";
import { bootstrapInputSchema } from "./bootstrapAdmin.validation.js";

const bootstrapAdmin = async (): Promise<void> => {
  if (!env.ADMIN_BOOTSTRAP_NAME || !env.ADMIN_BOOTSTRAP_EMAIL || !env.ADMIN_BOOTSTRAP_PASSWORD) {
    throw new Error("ADMIN_BOOTSTRAP_NAME, ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD must be explicitly configured for bootstrap");
  }
  const input = bootstrapInputSchema.parse({
    name: env.ADMIN_BOOTSTRAP_NAME,
    email: env.ADMIN_BOOTSTRAP_EMAIL,
    password: env.ADMIN_BOOTSTRAP_PASSWORD,
  });
  await connectDatabase();

  const existing = await UserModel.findOne({ email: input.email }).exec();
  if (existing) {
    if (existing.role !== ROLES.ADMIN) throw new Error("The bootstrap email belongs to a non-admin account");
    logger.info({ userId: existing._id.toString() }, "Admin account already exists; no changes made");
    return;
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
  const admin = await UserModel.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: ROLES.ADMIN,
    isActive: true,
    isEmailVerified: true,
  });
  logger.info({ userId: admin._id.toString() }, "Initial admin account created");
};

void bootstrapAdmin()
  .catch((error: unknown) => {
    logger.error({ err: error }, "Admin bootstrap failed");
    process.exitCode = 1;
  })
  .finally(async () => disconnectDatabase());
