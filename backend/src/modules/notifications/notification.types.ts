import type { Types } from "mongoose";
export const NOTIFICATION_CHANNELS = ["EMAIL", "SMS", "WHATSAPP", "IN_APP"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];
export const NOTIFICATION_STATUSES = ["PENDING", "QUEUED", "PROCESSING", "SENT", "DELIVERED", "FAILED", "CANCELLED"] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];
export interface NotificationRecipient { userId: Types.ObjectId | null; email: string | null; phone: string | null; }
export interface NotificationRecord { _id: Types.ObjectId; studentId: Types.ObjectId; eventType: string; idempotencyKey: string; channel: NotificationChannel; fallbackChannel: NotificationChannel | null; fallbackUsed: boolean; status: NotificationStatus; recipient: NotificationRecipient; templateKey: string; templateData: Record<string, string>; providerAcceptedAt: Date | null; deliveredAt: Date | null; failureReason: string | null; cancelledAt: Date | null; createdAt: Date; updatedAt: Date; }
export interface CreateNotificationInput { studentId: string; eventType: string; idempotencyKey: string; channel: NotificationChannel; fallbackChannel?: NotificationChannel; recipient: { userId?: string; email?: string; phone?: string }; templateKey: string; templateData?: Record<string, string>; }
