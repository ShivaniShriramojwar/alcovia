import { model, Schema, type Types } from "mongoose";
import { ONBOARDING_STAGES } from "../students/student.types.js";
import type { OnboardingRecord } from "./onboarding.types.js";

const historySchema = new Schema({ from: { type: String, enum: [...ONBOARDING_STAGES, null], default: null }, to: { type: String, enum: ONBOARDING_STAGES, required: true }, changedAt: { type: Date, required: true }, changedByUserId: { type: Schema.Types.ObjectId, ref: "User", default: null }, reason: { type: String, required: true } }, { _id: false });
const onboardingSchema = new Schema<OnboardingRecord>({
  studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, unique: true },
  sourceType: { type: String, enum: ["payment", "trial"], required: true },
  sourceId: { type: Schema.Types.ObjectId, required: true },
  idempotencyKey: { type: String, required: true, unique: true },
  stage: { type: String, enum: ONBOARDING_STAGES, required: true },
  stageHistory: { type: [historySchema], default: [] },
  startedAt: { type: Date, required: true }, completedAt: { type: Date, default: null },
}, { timestamps: true });
onboardingSchema.index({ sourceType: 1, sourceId: 1 }, { unique: true });

export interface ParentOnboardingLinkRecord { _id: Types.ObjectId; studentId: Types.ObjectId; tokenHash: string; expiresAt: Date; revokedAt: Date | null; usedAt: Date | null; createdByUserId: Types.ObjectId; createdAt: Date; updatedAt: Date; }
const parentLinkSchema = new Schema<ParentOnboardingLinkRecord>({
  studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true, index: true }, tokenHash: { type: String, required: true, unique: true, select: false }, expiresAt: { type: Date, required: true }, revokedAt: { type: Date, default: null }, usedAt: { type: Date, default: null }, createdByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
parentLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OnboardingModel = model<OnboardingRecord>("Onboarding", onboardingSchema);
export const ParentOnboardingLinkModel = model<ParentOnboardingLinkRecord>("ParentOnboardingLink", parentLinkSchema);
