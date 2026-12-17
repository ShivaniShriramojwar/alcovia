import { model, Schema, type Types } from "mongoose";

export const MENTOR_SESSION_STATUSES = ["SCHEDULED", "ATTENDED", "COMPLETED", "MISSED", "CANCELLED"] as const;
export type MentorSessionStatus = (typeof MENTOR_SESSION_STATUSES)[number];
export interface MentorSessionRecord { _id: Types.ObjectId; studentId: Types.ObjectId; mentorUserId: Types.ObjectId; scheduledStart: Date; scheduledEnd: Date; status: MentorSessionStatus; missedProcessed: boolean; createdAt: Date; updatedAt: Date; }
const schema = new Schema<MentorSessionRecord>({ studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, index: true }, mentorUserId: { type: Schema.Types.ObjectId, ref: "User", required: true }, scheduledStart: { type: Date, required: true, index: true }, scheduledEnd: { type: Date, required: true }, status: { type: String, enum: MENTOR_SESSION_STATUSES, default: "SCHEDULED", index: true }, missedProcessed: { type: Boolean, default: false } }, { timestamps: true });
schema.index({ studentId: 1, scheduledStart: -1 });
export const MentorSessionModel = model<MentorSessionRecord>("MentorSession", schema);
