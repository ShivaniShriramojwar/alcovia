import { model, Schema } from "mongoose";
import { TRIAL_STATUSES, type TrialRecord } from "./trial.types.js";
const historySchema = new Schema({ status: { type: String, enum: TRIAL_STATUSES, required: true }, at: { type: Date, required: true }, reason: { type: String, required: true } }, { _id: false });
const trialSchema = new Schema<TrialRecord>({
  studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, index: true }, parentName: { type: String, required: true }, parentEmail: { type: String, required: true, lowercase: true }, parentPhone: { type: String, required: true }, assignedCroId: { type: Schema.Types.ObjectId, ref: "CroProfile", required: true }, durationDays: { type: Number, required: true, min: 1, max: 90 }, startsAt: { type: Date, default: null }, expiresAt: { type: Date, default: null }, status: { type: String, enum: TRIAL_STATUSES, default: "pending", index: true }, grantedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true }, history: { type: [historySchema], default: [] }, onboardingInitiatedAt: { type: Date, default: null },
}, { timestamps: true });
trialSchema.index({ studentId: 1, status: 1 });
export const TrialModel = model<TrialRecord>("Trial", trialSchema);
