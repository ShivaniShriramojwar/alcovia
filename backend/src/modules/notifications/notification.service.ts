import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { enqueueNotification } from "../../queues/notification.queue.js";
import { enqueueReminder } from "../../queues/reminder.queue.js";
import { ROLES } from "../../shared/constants/roles.js";
import { AppError } from "../../shared/errors/AppError.js";
import { logger } from "../../shared/logger/logger.js";
import type { AuthenticationContext } from "../auth/auth.types.js";
import { croRepository } from "../cros/cro.repository.js";
import { onboardingRepository } from "../onboarding/onboarding.repository.js";
import { parentRepository } from "../parents/parent.repository.js";
import { assertCanAccessStudent } from "../students/student.policy.js";
import { notificationRepository } from "./notification.repository.js";
import type { CreateNotificationInput, NotificationChannel, NotificationStatus } from "./notification.types.js";

const studentScope = async (auth: AuthenticationContext): Promise<Types.ObjectId[] | undefined> => {
  if (auth.role === ROLES.ADMIN) return undefined;
  if (auth.role === ROLES.CRO) { const cro = await croRepository.findByUserId(auth.userId); return cro ? (await croRepository.assignedStudents(cro._id.toString())).map((student) => student._id) : []; }
  if (auth.role === ROLES.PARENT) { const parent = await parentRepository.findByUserId(auth.userId); return parent ? parentRepository.getStudentIdsForParent(parent._id.toString()) : []; }
  const { StudentProfileModel } = await import("../students/student.model.js"); const profile = await StudentProfileModel.findOne({ userId: new Types.ObjectId(auth.userId) }).select("_id").lean().exec(); return profile ? [profile._id] : [];
};
const maskEmail = (value: string | null) => value ? value.replace(/^(.).+(@.+)$/, "$1***$2") : null;
const maskPhone = (value: string | null) => value ? `${"*".repeat(Math.max(0, value.length - 4))}${value.slice(-4)}` : null;
const businessCopy: Record<string, { title: string; message: string }> = {
  STUDENT_CREATED: { title: "Student created", message: "A new student profile was created and is ready for onboarding." },
  PAYMENT_COMPLETED: { title: "Payment successful", message: "Payment was confirmed and the student onboarding workflow has started." },
  TRIAL_CREATED: { title: "Trial created", message: "A student trial was created and is ready for activation." },
  CRO_ASSIGNED: { title: "Student assigned", message: "A student was assigned to a CRO for onboarding support." },
  PARENT_FORM_PENDING: { title: "Parent form sent", message: "The parent onboarding form is ready for completion." },
  PARENT_FORM_COMPLETED: { title: "Parent form submitted", message: "The parent onboarding form was submitted successfully." },
  APP_ACTIVATION_PENDING: { title: "App activation required", message: "Parent onboarding is complete and student app activation is now required." },
  STUDENT_ONBOARDING: { title: "Student onboarding started", message: "Student onboarding has started." },
  STUDENT_ACTIVATED: { title: "Student onboarding completed", message: "The student activated the application and completed onboarding." },
};
const copyFor = (eventType: string) => businessCopy[eventType] ?? { title: eventType.replaceAll("_", " "), message: eventType.replaceAll("_", " ") };
let notificationRuntimeActive = false;
export const setNotificationRuntimeActive = (active: boolean): void => { notificationRuntimeActive = active; };
const publicNotification = <T extends { toObject?: () => Record<string, unknown> }>(item: T) => {
  const raw = item.toObject ? item.toObject() : item as Record<string, unknown>;
  const recipient = raw.recipient as { userId?: unknown; email?: string | null; phone?: string | null } | undefined;
  const { idempotencyKey: _idempotencyKey, templateData: _templateData, ...safe } = raw;
  return { ...safe, recipient: { userId: recipient?.userId ?? null, email: maskEmail(recipient?.email ?? null), phone: maskPhone(recipient?.phone ?? null) } };
};
const publicAttempt = <T extends { toObject?: () => Record<string, unknown> }>(item: T) => { const raw = item.toObject ? item.toObject() : item as Record<string, unknown>; const { providerIdempotencyKey: _key, ...safe } = raw; return safe; };

export const dispatchNotificationOutbox = async (limit = 100): Promise<number> => {
  await notificationRepository.recoverMissingOutbox(); let dispatched = 0;
  for (let count = 0; count < limit; count += 1) {
    const item = await notificationRepository.claimOutbox(); if (!item) break;
    try { const notification = await notificationRepository.findById(item.notificationId.toString()); if (!notification || ["CANCELLED", "DELIVERED", "SENT"].includes(notification.status)) { await notificationRepository.completeOutbox(item._id.toString()); continue; } await enqueueNotification(notification._id.toString(), notification.channel); await notificationRepository.setStatus(notification._id.toString(), "QUEUED"); await notificationRepository.completeOutbox(item._id.toString()); dispatched += 1; }
    catch (error) { const message = error instanceof Error ? error.message : "Unknown dispatch error"; await notificationRepository.releaseOutbox(item._id.toString(), message); logger.error({ err: error, outboxId: item._id.toString() }, "Notification outbox dispatch failed"); }
  }
  return dispatched;
};

export const notificationService = {
  async create(input: CreateNotificationInput) { const copy = copyFor(input.eventType); const notification = await notificationRepository.createWithOutbox({ ...input, title: input.title ?? copy.title, message: input.message ?? copy.message }); if (notificationRuntimeActive) void dispatchNotificationOutbox().catch((error: unknown) => logger.error({ err: error }, "Background outbox dispatch failed")); return notification; },
  async createBusinessEvent(input: { studentId: string; eventType: string; eventId: string; simulationRunId?: string; templateKey?: string; templateData?: Record<string, string>; channel?: NotificationChannel; fallbackChannel?: NotificationChannel }) {
    const recipient = await notificationRepository.resolveRecipient(input.studentId); if (!recipient) throw new AppError("Notification recipient could not be resolved", 409, "RECIPIENT_NOT_FOUND");
    const channel = input.channel ?? (recipient.email ? "EMAIL" : "SMS");
    return this.create({ studentId: input.studentId, eventType: input.eventType, idempotencyKey: `${input.eventType}:${input.eventId}`, ...(input.simulationRunId ? { simulationRunId: input.simulationRunId } : {}), channel, ...(input.fallbackChannel ? { fallbackChannel: input.fallbackChannel } : {}), recipient, templateKey: input.templateKey ?? input.eventType.toLowerCase(), templateData: input.templateData ?? {} });
  },
  async list(auth: AuthenticationContext, options: { status?: NotificationStatus; channel?: NotificationChannel; from?: Date; to?: Date; page: number; limit: number }) { const scope = await studentScope(auth); const result = await notificationRepository.list({ ...options, ...(scope ? { studentIds: scope } : {}) }); return { notifications: result.items.map(publicNotification), pagination: { page: options.page, limit: options.limit, total: result.total, pages: Math.ceil(result.total / options.limit) } }; },
  async get(auth: AuthenticationContext, id: string) { const item = await notificationRepository.findById(id); if (!item) throw new AppError("Notification was not found", 404, "NOTIFICATION_NOT_FOUND"); await assertCanAccessStudent(auth, item.studentId.toString()); return publicNotification(item); },
  async unreadCount(auth: AuthenticationContext) { const scope = await studentScope(auth); return notificationRepository.unreadCount(scope); },
  async markRead(auth: AuthenticationContext, id: string) { await this.get(auth, id); const item = await notificationRepository.markRead(id) ?? await notificationRepository.findById(id); return item ? publicNotification(item) : null; },
  async markAllRead(auth: AuthenticationContext) { const scope = await studentScope(auth); const result = await notificationRepository.markAllRead(scope); return { modifiedCount: result.modifiedCount }; },
  async attempts(auth: AuthenticationContext, id: string) { await this.get(auth, id); return (await notificationRepository.attempts(id)).map(publicAttempt); },
  async studentHistory(auth: AuthenticationContext, studentId: string, page: number, limit: number) { await assertCanAccessStudent(auth, studentId); const result = await notificationRepository.list({ studentIds: [new Types.ObjectId(studentId)], page, limit }); return { notifications: result.items.map(publicNotification), pagination: { page, limit, total: result.total, pages: Math.ceil(result.total / limit) } }; },
  async retry(auth: AuthenticationContext, id: string) { if (auth.role !== ROLES.ADMIN && auth.role !== ROLES.CRO) throw new AppError("Manual retry is not permitted", 403, "FORBIDDEN"); const raw = await notificationRepository.findById(id); if (!raw) throw new AppError("Notification was not found", 404, "NOTIFICATION_NOT_FOUND"); await assertCanAccessStudent(auth, raw.studentId.toString()); const item = await notificationRepository.claimRetry(id); if (!item) throw new AppError("Notification is not retryable or retry is already in progress", 409, "NOTIFICATION_NOT_RETRYABLE"); await notificationRepository.createOutbox(id, `${raw.idempotencyKey}:retry:${Date.now()}`); await dispatchNotificationOutbox(); const updated = await notificationRepository.findById(id); return updated ? publicNotification(updated) : null; },
};

export const nextAllowedReminderTime = (candidate: Date, quietStartHour = env.REMINDER_QUIET_START_HOUR, quietEndHour = env.REMINDER_QUIET_END_HOUR): Date => { const kolkata = new Date(candidate.getTime() + 330 * 60_000); const hour = kolkata.getUTCHours(); if (hour >= quietStartHour || hour < quietEndHour) { if (hour >= quietStartHour) kolkata.setUTCDate(kolkata.getUTCDate() + 1); kolkata.setUTCHours(quietEndHour, 0, 0, 0); return new Date(kolkata.getTime() - 330 * 60_000); } return candidate; };
export const reminderDecision = (stage: string | null, expectedStage: string, dueAt: Date, now: Date, quietStartHour = env.REMINDER_QUIET_START_HOUR, quietEndHour = env.REMINDER_QUIET_END_HOUR): { kind: "CANCEL" | "DEFER" | "PROCESS"; at?: Date; reason?: string } => {
  if (!stage || stage !== expectedStage || stage === "active") return { kind: "CANCEL", reason: stage === "app_activation_pending" && expectedStage === "parent_form_pending" ? "parent-form-completed" : "onboarding-stage-changed" };
  const allowed = nextAllowedReminderTime(dueAt, quietStartHour, quietEndHour);
  if (allowed.getTime() > now.getTime()) return { kind: "DEFER", at: allowed };
  return { kind: "PROCESS", at: now };
};
export const reminderService = {
  async schedule(studentId: string, onboardingId: string, stage: string, settings: { intervalHours?: number; maxReminders?: number; quietStartHour?: number; quietEndHour?: number } = {}) { const intervalHours = settings.intervalHours ?? env.REMINDER_INTERVAL_HOURS; const nextRunAt = new Date(Date.now() + intervalHours * 3_600_000); const record = await notificationRepository.createReminder({ studentId, onboardingId, stage, nextRunAt, intervalHours, maxReminders: settings.maxReminders ?? env.REMINDER_MAX_COUNT, quietStartHour: settings.quietStartHour ?? env.REMINDER_QUIET_START_HOUR, quietEndHour: settings.quietEndHour ?? env.REMINDER_QUIET_END_HOUR }); await enqueueReminder(record._id.toString(), record.nextRunAt); return record; },
  async recover() { const due = await notificationRepository.dueReminders(); await Promise.all(due.map((record) => enqueueReminder(record._id.toString(), record.nextRunAt))); return due.length; },
  cancelStudent: (studentId: string, reason: string) => notificationRepository.cancelStudentReminders(studentId, reason),
};
businessCopy.MISSED_MENTOR_SESSION = { title: "Missed mentor session", message: "A scheduled mentor session was missed and requires follow-up." };
businessCopy.STUDENT_INACTIVITY = { title: "Study activity reminder", message: "No recent study activity was recorded for this student." };
businessCopy.STUDENT_INACTIVITY_ESCALATION = { title: "Student inactivity escalation", message: "Repeated inactivity requires CRO follow-up." };
