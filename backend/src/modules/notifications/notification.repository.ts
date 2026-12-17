import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { ParentProfileModel } from "../parents/parent.model.js";
import { StudentGuardianModel } from "../parents/studentGuardian.model.js";
import { StudentProfileModel } from "../students/student.model.js";
import { NotificationAttemptModel } from "./notificationAttempt.model.js";
import { NotificationModel, NotificationOutboxModel, ReminderScheduleModel } from "./notification.model.js";
import { NotificationTemplateModel } from "./notificationTemplate.model.js";
import type { CreateNotificationInput, NotificationChannel, NotificationStatus } from "./notification.types.js";

export const notificationRepository = {
  unreadCount: (studentIds?: Types.ObjectId[]) => NotificationModel.countDocuments({ readAt: null, ...(studentIds ? { studentId: { $in: studentIds } } : {}) }),
  markRead: (id: string) => NotificationModel.findOneAndUpdate({ _id: new Types.ObjectId(id), readAt: null }, { $set: { readAt: new Date() } }, { returnDocument: "after" }).exec(),
  markAllRead: (studentIds?: Types.ObjectId[]) => NotificationModel.updateMany({ readAt: null, ...(studentIds ? { studentId: { $in: studentIds } } : {}) }, { $set: { readAt: new Date() } }).exec(),
  async createWithOutbox(input: CreateNotificationInput) {
    const existing = await NotificationModel.findOne({ idempotencyKey: input.idempotencyKey }).exec(); if (existing) return existing;
    const notification = await NotificationModel.create({ studentId: input.studentId, eventType: input.eventType, title: input.title ?? input.eventType, message: input.message ?? input.eventType, idempotencyKey: input.idempotencyKey, simulationRunId: input.simulationRunId ?? null, channel: input.channel, fallbackChannel: input.fallbackChannel ?? null, recipient: { userId: input.recipient.userId ?? null, email: input.recipient.email ?? null, phone: input.recipient.phone ?? null }, templateKey: input.templateKey, templateData: input.templateData ?? {} });
    await NotificationOutboxModel.updateOne({ eventKey: input.idempotencyKey }, { $setOnInsert: { notificationId: notification._id, eventKey: input.idempotencyKey } }, { upsert: true }).exec();
    return notification;
  },
  findById: (id: string) => NotificationModel.findById(id).exec(),
  list: async (options: { studentIds?: Types.ObjectId[]; status?: NotificationStatus; channel?: NotificationChannel; from?: Date; to?: Date; page: number; limit: number }) => { const filter: Record<string, unknown> = {}; if (options.studentIds) filter.studentId = { $in: options.studentIds }; if (options.status) filter.status = options.status; if (options.channel) filter.channel = options.channel; if (options.from || options.to) filter.createdAt = { ...(options.from ? { $gte: options.from } : {}), ...(options.to ? { $lte: options.to } : {}) }; const [items, total] = await Promise.all([NotificationModel.find(filter).sort({ createdAt: -1 }).skip((options.page - 1) * options.limit).limit(options.limit).exec(), NotificationModel.countDocuments(filter).exec()]); return { items, total }; },
  attempts: (id: string) => NotificationAttemptModel.find({ notificationId: new Types.ObjectId(id) }).sort({ attemptNumber: 1 }).exec(),
  nextAttemptNumber: async (id: string) => (await NotificationAttemptModel.countDocuments({ notificationId: new Types.ObjectId(id) }).exec()) + 1,
  createOutbox: (notificationId: string, eventKey: string) => NotificationOutboxModel.updateOne({ eventKey }, { $setOnInsert: { notificationId: new Types.ObjectId(notificationId), eventKey } }, { upsert: true }).exec(),
  setStatus: (id: string, status: NotificationStatus, changes: Record<string, unknown> = {}) => NotificationModel.findByIdAndUpdate(id, { $set: { status, ...changes } }, { returnDocument: "after" }).exec(),
  claimRetry: (id: string) => NotificationModel.findOneAndUpdate({ _id: new Types.ObjectId(id), status: { $in: ["FAILED", "CANCELLED"] } }, { $set: { status: "PENDING", failureReason: null, cancelledAt: null } }, { returnDocument: "after" }).exec(),
  useFallback: (id: string, channel: NotificationChannel, reason: string) => NotificationModel.findByIdAndUpdate(id, { $set: { channel, fallbackUsed: true, status: "PENDING", failureReason: reason } }, { returnDocument: "after" }).exec(),
  createAttempt: (notificationId: string, attemptNumber: number, channel: NotificationChannel, provider: string, key: string) => NotificationAttemptModel.create({ notificationId, attemptNumber, channel, provider, providerIdempotencyKey: key, status: "PROCESSING", startedAt: new Date() }),
  acceptAttempt: (id: string) => NotificationAttemptModel.findByIdAndUpdate(id, { $set: { status: "ACCEPTED", completedAt: new Date(), retryable: false } }).exec(),
  failAttempt: (id: string, reason: string, retryable: boolean) => NotificationAttemptModel.findByIdAndUpdate(id, { $set: { status: "FAILED", completedAt: new Date(), failureReason: reason, retryable } }).exec(),
  findTemplate: (key: string, channel: NotificationChannel) => NotificationTemplateModel.findOne({ key, channel, isActive: true }).exec(),
  claimOutbox: () => NotificationOutboxModel.findOneAndUpdate({ $or: [{ status: "PENDING" }, { status: "PROCESSING", leaseUntil: { $lte: new Date() } }] }, { $set: { status: "PROCESSING", leaseUntil: new Date(Date.now() + env.NOTIFICATION_OUTBOX_LEASE_MS), lastError: null }, $inc: { attempts: 1 } }, { sort: { createdAt: 1 }, returnDocument: "after" }).exec(),
  completeOutbox: (id: string) => NotificationOutboxModel.findByIdAndUpdate(id, { $set: { status: "COMPLETED", processedAt: new Date(), leaseUntil: null } }).exec(),
  releaseOutbox: (id: string, error: string) => NotificationOutboxModel.findByIdAndUpdate(id, { $set: { status: "PENDING", leaseUntil: null, lastError: error } }).exec(),
  async recoverMissingOutbox() { const notifications = await NotificationModel.find({ status: { $in: ["PENDING", "QUEUED"] } }).select("_id idempotencyKey").lean().exec(); if (notifications.length) await NotificationOutboxModel.bulkWrite(notifications.map((item) => ({ updateOne: { filter: { eventKey: item.idempotencyKey }, update: { $setOnInsert: { notificationId: item._id, eventKey: item.idempotencyKey } }, upsert: true } }))); },
  async resolveRecipient(studentId: string) { const student = await StudentProfileModel.findById(studentId).exec(); if (!student) return null; const link = await StudentGuardianModel.findOne({ studentId: student._id }).sort({ isPrimary: -1, createdAt: 1 }).lean().exec(); const parent = link ? await ParentProfileModel.findById(link.parentId).exec() : null; const userId = parent?.userId?.toString() ?? student.userId?.toString(); const email = parent?.email ?? student.email; const phone = parent?.phone ?? student.phone; return { ...(userId ? { userId } : {}), ...(email ? { email } : {}), ...(phone ? { phone } : {}) }; },
  createReminder: (input: { studentId: string; onboardingId: string; stage: string; nextRunAt: Date; intervalHours: number; maxReminders: number; quietStartHour: number; quietEndHour: number }) => ReminderScheduleModel.findOneAndUpdate({ onboardingId: new Types.ObjectId(input.onboardingId), stage: input.stage }, { $setOnInsert: input }, { upsert: true, returnDocument: "after" }).exec(),
  findReminder: (id: string) => ReminderScheduleModel.findById(id).exec(),
  dueReminders: (now = new Date()) => ReminderScheduleModel.find({ status: "SCHEDULED", nextRunAt: { $lte: now } }).exec(),
  updateReminder: (id: string, changes: Record<string, unknown>) => ReminderScheduleModel.findByIdAndUpdate(id, { $set: changes }, { returnDocument: "after" }).exec(),
  cancelStudentReminders: (studentId: string, reason: string) => ReminderScheduleModel.updateMany({ studentId: new Types.ObjectId(studentId), status: "SCHEDULED" }, { $set: { status: "CANCELLED", cancellationReason: reason } }).exec(),
};
