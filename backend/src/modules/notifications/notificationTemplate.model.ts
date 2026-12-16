import { model, Schema, type Types } from "mongoose";
import { NOTIFICATION_CHANNELS, type NotificationChannel } from "./notification.types.js";
export interface NotificationTemplateRecord { _id: Types.ObjectId; key: string; channel: NotificationChannel; subject: string | null; body: string; isActive: boolean; createdAt: Date; updatedAt: Date; }
const schema = new Schema<NotificationTemplateRecord>({ key: { type: String, required: true }, channel: { type: String, enum: NOTIFICATION_CHANNELS, required: true }, subject: { type: String, default: null }, body: { type: String, required: true }, isActive: { type: Boolean, default: true } }, { timestamps: true });
schema.index({ key: 1, channel: 1 }, { unique: true });
export const NotificationTemplateModel = model<NotificationTemplateRecord>("NotificationTemplate", schema);
