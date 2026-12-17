import "dotenv/config";
import { z } from "zod";

export const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().max(65_535).default(4000),
  API_PREFIX: z.string().startsWith("/").default("/api/v1"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  REFRESH_COOKIE_NAME: z.string().min(1).default("alcovia_refresh_token"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  PAYMENT_PROVIDER: z.enum(["mock", "razorpay"]).default("mock"),
  RAZORPAY_KEY_SECRET: z.string().min(16).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(16).optional(),
  NOTIFICATION_WORKER_CONCURRENCY: z.coerce.number().int().positive().default(5),
  NOTIFICATION_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(3),
  NOTIFICATION_OUTBOX_LEASE_MS: z.coerce.number().int().positive().default(60_000),
  REMINDER_WORKER_CONCURRENCY: z.coerce.number().int().positive().default(2),
  REMINDER_INTERVAL_HOURS: z.coerce.number().positive().default(4),
  REMINDER_MAX_COUNT: z.coerce.number().int().positive().default(5),
  REMINDER_QUIET_START_HOUR: z.coerce.number().int().min(0).max(23).default(20),
  REMINDER_QUIET_END_HOUR: z.coerce.number().int().min(0).max(23).default(8),
  SIMULATION_ENABLED: z.enum(["true", "false"]).default("true").transform((value) => value === "true"),
  INACTIVITY_THRESHOLD_DAYS: z.coerce.number().int().positive().default(7),
  ENGAGEMENT_SCAN_INTERVAL_MS: z.coerce.number().int().min(60_000).default(3_600_000),
  DAILY_STUDY_LOG_CUTOFF_HOUR: z.coerce.number().int().min(0).max(23).default(18),
  DAILY_STUDY_LOG_FOLLOWUP_HOURS: z.coerce.number().positive().default(4),
  ADMIN_BOOTSTRAP_NAME: z.string().min(2).optional(),
  ADMIN_BOOTSTRAP_EMAIL: z.string().email().optional(),
  ADMIN_BOOTSTRAP_PASSWORD: z.string().min(12).optional(),
});

const placeholderPattern = /^(?:replace-with|local-|changeme|change[-_]?me|example|test[-_]?|dev[-_]?)/i;

export const validateEnvironment = (input: Record<string, unknown>) => {
  const result = environmentSchema.safeParse(input);
  if (!result.success) return result;
  if (result.data.NODE_ENV === "production") {
    const issues: { path: string[]; message: string }[] = [];
    const requiredSecrets = ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"] as const;
    for (const key of requiredSecrets) {
      const value = result.data[key];
      if (placeholderPattern.test(value)) issues.push({ path: [key], message: "must be a production secret, not a placeholder" });
    }
    if (result.data.JWT_ACCESS_SECRET === result.data.JWT_REFRESH_SECRET) issues.push({ path: ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"], message: "must be independently configured" });
    if (result.data.PAYMENT_PROVIDER === "razorpay") {
      for (const key of ["RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"] as const) {
        const value = result.data[key];
        if (!value) issues.push({ path: [key], message: "is required when PAYMENT_PROVIDER=razorpay" });
        else if (placeholderPattern.test(value)) issues.push({ path: [key], message: "must be a production secret, not a placeholder" });
      }
      if (result.data.RAZORPAY_KEY_SECRET && result.data.RAZORPAY_KEY_SECRET === result.data.RAZORPAY_WEBHOOK_SECRET) issues.push({ path: ["RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"], message: "must be independently configured" });
    }
    if (issues.length) return { success: false as const, error: { issues } };
  }
  return result;
};

const result = validateEnvironment(process.env);

if (!result.success) {
  const details = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join(", ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const env = Object.freeze(result.data);
