import { model, Schema, type Types } from "mongoose";
import { NOTIFICATION_CHANNELS, NOTIFICATION_STATUSES, type NotificationRecord } from "./notification.types.js";
const notificationSchema = new Schema<NotificationRecord>({
  studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, index: true }, eventType: { type: String, required: true, index: true }, idempotencyKey: { type: String, required: true, unique: true }, channel: { type: String, enum: NOTIFICATION_CHANNELS, required: true }, fallbackChannel: { type: String, enum: NOTIFICATION_CHANNELS, default: null }, fallbackUsed: { type: Boolean, default: false }, status: { type: String, enum: NOTIFICATION_STATUSES, default: "PENDING", index: true }, recipient: { userId: { type: Schema.Types.ObjectId, ref: "User", default: null }, email: { type: String, default: null }, phone: { type: String, default: null } }, templateKey: { type: String, required: true }, templateData: { type: Map, of: String, default: {} }, providerAcceptedAt: { type: Date, default: null }, deliveredAt: { type: Date, default: null }, failureReason: { type: String, default: null }, cancelledAt: { type: Date, default: null },
}, { timestamps: true });
notificationSchema.index({ studentId: 1, createdAt: -1 });

export interface NotificationOutboxRecord { _id: Types.ObjectId; notificationId: Types.ObjectId; eventKey: string; status: "PENDING" | "PROCESSING" | "COMPLETED"; leaseUntil: Date | null; attempts: number; lastError: string | null; processedAt: Date | null; createdAt: Date; updatedAt: Date; }
const outboxSchema = new Schema<NotificationOutboxRecord>({ notificationId: { type: Schema.Types.ObjectId, ref: "Notification", required: true }, eventKey: { type: String, required: true, unique: true }, status: { type: String, enum: ["PENDING", "PROCESSING", "COMPLETED"], default: "PENDING", index: true }, leaseUntil: { type: Date, default: null }, attempts: { type: Number, default: 0 }, lastError: { type: String, default: null }, processedAt: { type: Date, default: null } }, { timestamps: true });
outboxSchema.index({ status: 1, leaseUntil: 1, createdAt: 1 });

export interface ReminderScheduleRecord { _id: Types.ObjectId; studentId: Types.ObjectId; onboardingId: Types.ObjectId; stage: string; status: "SCHEDULED" | "CANCELLED" | "COMPLETED"; reminderCount: number; maxReminders: number; intervalHours: number; nextRunAt: Date; cancellationReason: string | null; createdAt: Date; updatedAt: Date; }
const reminderSchema = new Schema<ReminderScheduleRecord>({ studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, index: true }, onboardingId: { type: Schema.Types.ObjectId, ref: "Onboarding", required: true }, stage: { type: String, required: true }, status: { type: String, enum: ["SCHEDULED", "CANCELLED", "COMPLETED"], default: "SCHEDULED", index: true }, reminderCount: { type: Number, default: 0 }, maxReminders: { type: Number, required: true }, intervalHours: { type: Number, required: true }, nextRunAt: { type: Date, required: true, index: true }, cancellationReason: { type: String, default: null } }, { timestamps: true });
reminderSchema.index({ onboardingId: 1, stage: 1 }, { unique: true });

export const NotificationModel = model<NotificationRecord>("Notification", notificationSchema);
export const NotificationOutboxModel = model<NotificationOutboxRecord>("NotificationOutbox", outboxSchema);
export const ReminderScheduleModel = model<ReminderScheduleRecord>("ReminderSchedule", reminderSchema);
