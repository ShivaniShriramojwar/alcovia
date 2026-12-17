import { Worker, type Job } from "bullmq";
import { redis } from "../../config/redis.js";
import { env } from "../../config/env.js";
import { notificationRepository } from "../../modules/notifications/notification.repository.js";
import { ProviderError, type NotificationProvider } from "../../modules/notifications/providers/notification-provider.interface.js";
import { emailProvider } from "../../modules/notifications/providers/email.provider.js";
import { smsProvider } from "../../modules/notifications/providers/sms.provider.js";
import { whatsappProvider } from "../../modules/notifications/providers/whatsapp.provider.js";
import { enqueueNotification, NOTIFICATION_QUEUE } from "../notification.queue.js";
import { logger } from "../../shared/logger/logger.js";

const providers: Partial<Record<string, NotificationProvider>> = { EMAIL: emailProvider, SMS: smsProvider, WHATSAPP: whatsappProvider };
const render = (template: string, data: Record<string, string>) => Object.entries(data).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), template);
const processNotification = async (job: Job<{ notificationId: string }>) => {
  const notification = await notificationRepository.findById(job.data.notificationId); if (!notification || ["CANCELLED", "SENT", "DELIVERED"].includes(notification.status)) return;
  const provider = providers[notification.channel]; if (!provider) { await notificationRepository.setStatus(notification._id.toString(), "FAILED", { failureReason: `No provider for ${notification.channel}` }); return; }
  const template = await notificationRepository.findTemplate(notification.templateKey, notification.channel); const body = render(template?.body ?? notification.message, notification.templateData); const subject = template?.subject ? render(template.subject, notification.templateData) : notification.title;
  const recipient = notification.channel === "EMAIL" ? notification.recipient.email : notification.recipient.phone; if (!recipient) { await notificationRepository.setStatus(notification._id.toString(), "FAILED", { failureReason: "Recipient address is missing" }); return; }
  await notificationRepository.setStatus(notification._id.toString(), "PROCESSING"); const attemptNumber = await notificationRepository.nextAttemptNumber(notification._id.toString()); const key = `${notification._id}-${notification.channel}-${attemptNumber}`; const attempt = await notificationRepository.createAttempt(notification._id.toString(), attemptNumber, notification.channel, provider.name, key);
  try { const accepted = await provider.send({ channel: notification.channel, recipient, ...(subject ? { subject } : {}), body, idempotencyKey: key }); await notificationRepository.acceptAttempt(attempt._id.toString()); await notificationRepository.setStatus(notification._id.toString(), "SENT", { providerAcceptedAt: accepted.acceptedAt, failureReason: null }); }
  catch (error) { const retryable = error instanceof ProviderError ? error.retryable : true; const reason = error instanceof Error ? error.message : "Provider failure"; await notificationRepository.failAttempt(attempt._id.toString(), reason, retryable); const finalAttempt = !retryable || attemptNumber >= env.NOTIFICATION_MAX_ATTEMPTS; if (finalAttempt && notification.fallbackChannel && !notification.fallbackUsed) { const fallback = await notificationRepository.useFallback(notification._id.toString(), notification.fallbackChannel, reason); if (fallback) await enqueueNotification(fallback._id.toString(), fallback.channel); return; } if (finalAttempt) { await notificationRepository.setStatus(notification._id.toString(), "FAILED", { failureReason: reason }); return; } await notificationRepository.setStatus(notification._id.toString(), "QUEUED", { failureReason: reason }); throw error; }
};
let worker: Worker<{ notificationId: string }> | undefined; let connection: ReturnType<typeof redis.duplicate> | undefined;
export const startNotificationWorker = () => { if (!worker) { connection = redis.duplicate(); worker = new Worker(NOTIFICATION_QUEUE, processNotification, { connection, concurrency: env.NOTIFICATION_WORKER_CONCURRENCY }); worker.on("failed", (job, error) => logger.error({ err: error, jobId: job?.id }, "Notification worker failure")); } return worker; };
export const closeNotificationWorker = async () => { await worker?.close(); await connection?.quit(); worker = undefined; connection = undefined; };
