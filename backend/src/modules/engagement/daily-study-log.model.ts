import { model, Schema, type Types } from "mongoose";
export interface DailyStudyLogReminder { _id: Types.ObjectId; studentId: Types.ObjectId; dateKey: string; studentNotifiedAt: Date | null; parentNotifiedAt: Date | null; completedAt: Date | null; nextDueAt: Date; createdAt: Date; updatedAt: Date }
const schema = new Schema<DailyStudyLogReminder>({ studentId: { type: Schema.Types.ObjectId, required: true, ref: "StudentProfile" }, dateKey: { type: String, required: true }, studentNotifiedAt: { type: Date, default: null }, parentNotifiedAt: { type: Date, default: null }, completedAt: { type: Date, default: null }, nextDueAt: { type: Date, required: true } }, { timestamps: true });
schema.index({ studentId: 1, dateKey: 1 }, { unique: true });
export const DailyStudyLogReminderModel = model<DailyStudyLogReminder>("DailyStudyLogReminder", schema);
